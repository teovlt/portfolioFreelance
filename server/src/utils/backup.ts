import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import mongoose, { Types, mongo } from "mongoose";
import { BackupRun, BackupStatus, BackupTrigger } from "../models/BackupRun.js";
import { BackupSettings } from "../models/BackupSettings.js";
import { backupEmail, escapeHtml, isEmailConfigured, layoutEmail, sendEmail } from "./email.js";

/**
 * Nightly backup of the whole database, emailed to BACKUP_EMAIL (else the
 * contact inbox). A safety net on top of the database host's own backups.
 *
 * The archive holds personal data (visitors' messages and bookings, the admin's
 * password hash), so it is always encrypted (AES-256-GCM with
 * BACKUP_ENCRYPTION_KEY) before leaving the server. Format:
 *   "TVBK1" | IV (12 bytes) | auth tag (16 bytes) | ciphertext of gzip(NDJSON lines `{ collection, document }`)
 * Documents are canonical Extended JSON, so ObjectIds and dates survive the
 * round trip. restoreArchive() reads it back (`pnpm backup:restore <file>`).
 *
 * Uploaded images live on the server's disk, not in the database: they are not
 * part of the archive.
 */

const MAGIC = Buffer.from("TVBK1");
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

// Resend takes 40 MB per email once base64-encoded (×4/3)
export const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;

// Hour of the nightly backup, Paris time
export const BACKUP_HOUR = Number(process.env.BACKUP_HOUR ?? 2);
const TIME_ZONE = "Europe/Paris";

const parseKey = (hexKey: string): Buffer => {
  const key = Buffer.from(hexKey, "hex");
  if (key.length !== 32) throw new Error("BACKUP_ENCRYPTION_KEY must be 64 hexadecimal characters (openssl rand -hex 32)");
  return key;
};

export const encryptArchive = (plain: Buffer, hexKey: string): Buffer => {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", parseKey(hexKey), iv);
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), ciphertext]);
};

// Throws when the key is wrong or the file was altered (authenticated encryption)
export const decryptArchive = (encrypted: Buffer, hexKey: string): Buffer => {
  if (!encrypted.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error("Not a portfolio backup file");
  const iv = encrypted.subarray(MAGIC.length, MAGIC.length + IV_LENGTH);
  const tag = encrypted.subarray(MAGIC.length + IV_LENGTH, MAGIC.length + IV_LENGTH + TAG_LENGTH);
  const decipher = createDecipheriv("aes-256-gcm", parseKey(hexKey), iv);
  decipher.setAuthTag(tag);
  try {
    return Buffer.concat([decipher.update(encrypted.subarray(MAGIC.length + IV_LENGTH + TAG_LENGTH)), decipher.final()]);
  } catch {
    throw new Error("Cannot decrypt the backup: wrong key or corrupted file");
  }
};

const connectedDb = () => {
  const db = mongoose.connection.db;
  if (!db) throw new Error("Not connected to the database");
  return db;
};

// Every document of every collection, as gzipped NDJSON (held in memory: fine at this size)
export const exportDatabase = async (): Promise<{ archive: Buffer; documentCount: number }> => {
  const db = connectedDb();
  const lines: string[] = [];
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    if (name.startsWith("system.")) continue;
    for await (const document of db.collection(name).find()) {
      lines.push(mongo.BSON.EJSON.stringify({ collection: name, document }, { relaxed: false }));
    }
  }
  return { archive: gzipSync(lines.join("\n")), documentCount: lines.length };
};

/**
 * Inserts a backup into the connected database, keeping every _id. Refuses to
 * touch a collection that already has documents: restore into an empty
 * database, then point the server to it.
 */
export const restoreArchive = async (encrypted: Buffer, hexKey: string): Promise<Record<string, number>> => {
  const db = connectedDb();
  const byCollection = new Map<string, mongo.BSON.Document[]>();
  for (const line of gunzipSync(decryptArchive(encrypted, hexKey)).toString("utf8").split("\n")) {
    if (!line) continue;
    const { collection, document } = mongo.BSON.EJSON.parse(line, { relaxed: false }) as {
      collection: string;
      document: mongo.BSON.Document;
    };
    const documents = byCollection.get(collection) ?? [];
    documents.push(document);
    byCollection.set(collection, documents);
  }

  for (const name of byCollection.keys()) {
    if ((await db.collection(name).estimatedDocumentCount()) > 0) {
      throw new Error(`Collection "${name}" is not empty: restore into an empty database`);
    }
  }

  const restored: Record<string, number> = {};
  for (const [name, documents] of byCollection) {
    await db.collection(name).insertMany(documents, { ordered: false });
    restored[name] = documents.length;
  }
  return restored;
};

export const createEncryptedArchive = async (hexKey: string) => {
  const { archive, documentCount } = await exportDatabase();
  return { encrypted: encryptArchive(archive, hexKey), documentCount };
};

const parisDay = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
const parisHour = (date: Date) =>
  Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: TIME_ZONE }).format(date));

export const archiveFilename = (now = new Date()) => `portfolio-${parisDay(now)}.tvbk`;

const formatSize = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} Mo`;

// Why backups cannot be sent from this server (French, shown in the dashboard), or null when they can
export const backupConfigError = async (): Promise<string | null> => {
  if (!process.env.BACKUP_ENCRYPTION_KEY) return "Aucune clé de chiffrement configurée sur ce serveur (BACKUP_ENCRYPTION_KEY)";
  if (!isEmailConfigured()) return "L'envoi d'emails n'est pas configuré sur ce serveur (RESEND_API_KEY et EMAIL_FROM)";
  if (!(await backupEmail())) return "Aucune adresse ne reçoit les sauvegardes (BACKUP_EMAIL)";
  return null;
};

export const getBackupSettings = async () => (await BackupSettings.findOne()) ?? (await BackupSettings.create({ isEnabled: false }));

// One backup at a time: the export is held in memory
let isRunning = false;
export const isBackupRunning = () => isRunning;

/**
 * Exports, encrypts and emails the database, and records the run. Failures
 * (archive too large, Resend down...) are recorded and, when possible, emailed
 * instead of the archive; it never throws.
 */
export const runDatabaseBackup = async ({ trigger, user }: { trigger: BackupTrigger; user?: Types.ObjectId }) => {
  isRunning = true;
  const recipient = (await backupEmail()) ?? undefined;
  const run = { trigger, user, recipient };
  let exported: { documentCount: number; sizeBytes: number } | undefined;
  try {
    const configError = await backupConfigError();
    if (configError) throw new Error(configError);

    const { encrypted, documentCount } = await createEncryptedArchive(process.env.BACKUP_ENCRYPTION_KEY!);
    exported = { documentCount, sizeBytes: encrypted.length };
    if (encrypted.length > MAX_ARCHIVE_BYTES) throw new Error(`Archive trop lourde pour un email (${formatSize(encrypted.length)})`);

    const filename = archiveFilename();
    await sendEmail({
      to: recipient!,
      subject: `Sauvegarde du portfolio : ${filename}`,
      html: layoutEmail(
        "Sauvegarde de la base de données",
        `<p>La sauvegarde est en pièce jointe : <strong>${escapeHtml(filename)}</strong> (${formatSize(encrypted.length)}, ${documentCount} documents).</p>
         <p>Elle est chiffrée avec BACKUP_ENCRYPTION_KEY. Pour la restaurer dans une base vide :</p>
         <p><code>pnpm backup:restore ${escapeHtml(filename)}</code></p>`,
      ),
      attachments: [{ filename, content: encrypted }],
    });
    return await BackupRun.create({ ...run, ...exported, filename, status: BackupStatus.SUCCESS });
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error("Database backup failed:", reason);
    if (recipient && isEmailConfigured()) {
      await sendEmail({
        to: recipient,
        subject: "Échec de la sauvegarde du portfolio",
        html: layoutEmail(
          "Échec de la sauvegarde",
          `<p>La sauvegarde de la base n'a pas pu être envoyée :</p><p><code>${escapeHtml(reason)}</code></p>`,
        ),
      }).catch((mailErr) => console.error("Failed to report the backup failure", mailErr));
    }
    return await BackupRun.create({ ...run, ...exported, error: reason, status: BackupStatus.FAILED });
  } finally {
    isRunning = false;
  }
};

const CHECK_EVERY = 10 * 60 * 1000;

// Wakes up every 10 minutes and backs up once during BACKUP_HOUR (Paris time),
// while backups are enabled from the dashboard. A recent scheduled run in the
// history prevents a second one after a restart within that hour.
export const scheduleBackups = () => {
  const tick = async () => {
    const now = new Date();
    if (parisHour(now) !== BACKUP_HOUR || isRunning) return;
    if (!(await getBackupSettings()).isEnabled) return;
    const alreadyDone = await BackupRun.exists({
      trigger: BackupTrigger.SCHEDULED,
      createdAt: { $gte: new Date(now.getTime() - 2 * 60 * 60 * 1000) },
    });
    if (!alreadyDone) await runDatabaseBackup({ trigger: BackupTrigger.SCHEDULED });
  };
  setInterval(() => tick().catch((err) => console.error("Backup scheduler failed", err)), CHECK_EVERY).unref();
};
