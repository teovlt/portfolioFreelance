import { Request, Response } from "express";
import { HttpError } from "../middleware/error.middleware.js";
import { BackupRun, BackupTrigger } from "../models/BackupRun.js";
import {
  BACKUP_HOUR,
  archiveFilename,
  backupConfigError,
  createEncryptedArchive,
  getBackupSettings,
  isBackupRunning,
  runDatabaseBackup,
} from "../utils/backup.js";
import { backupEmail, contactEmail } from "../utils/email.js";

const HISTORY_SIZE = 30;

// What the backups screen shows: whether backups are on, where they go, and
// which secrets the environment provides (never the secrets themselves)
const describeConfiguration = async () => {
  const [settings, configError, recipient, contact] = await Promise.all([
    getBackupSettings(),
    backupConfigError(),
    backupEmail(),
    contactEmail(),
  ]);
  return {
    isEnabled: settings.isEnabled,
    isActive: settings.isEnabled && configError === null,
    configError,
    schedule: `Tous les jours à ${String(BACKUP_HOUR).padStart(2, "0")}:00 (heure de Paris)`,
    backupEmail: recipient,
    contactEmail: contact,
    isEncryptionKeyConfigured: Boolean(process.env.BACKUP_ENCRYPTION_KEY),
  };
};

export const getBackups = async (req: Request, res: Response) => {
  const [configuration, runs] = await Promise.all([
    describeConfiguration(),
    BackupRun.find().sort({ createdAt: -1 }).limit(HISTORY_SIZE).populate("user", "username"),
  ]);
  res.json({ configuration, runs });
};

export const updateBackupSettings = async (req: Request, res: Response) => {
  const isEnabled = Boolean(req.body?.isEnabled);
  if (isEnabled) {
    const error = await backupConfigError();
    if (error) throw new HttpError(400, error);
  }
  const settings = await getBackupSettings();
  settings.isEnabled = isEnabled;
  await settings.save();
  res.json({ configuration: await describeConfiguration() });
};

// Runs a backup now; the returned run's status tells whether it was delivered
export const runBackupNow = async (req: Request, res: Response) => {
  const error = await backupConfigError();
  if (error) throw new HttpError(400, error);
  if (isBackupRunning()) throw new HttpError(409, "Une sauvegarde est déjà en cours");

  const run = await runDatabaseBackup({ trigger: BackupTrigger.MANUAL, user: req.user!._id });
  await run.populate("user", "username");
  res.status(201).json({ run });
};

// A fresh encrypted archive (same format as the emailed one), readable only with BACKUP_ENCRYPTION_KEY
export const downloadBackup = async (req: Request, res: Response) => {
  const key = process.env.BACKUP_ENCRYPTION_KEY;
  if (!key) throw new HttpError(400, "Aucune clé de chiffrement configurée sur ce serveur (BACKUP_ENCRYPTION_KEY)");

  const { encrypted } = await createEncryptedArchive(key);
  res.attachment(archiveFilename()).type("application/octet-stream").send(encrypted);
};
