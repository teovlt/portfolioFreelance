import "dotenv/config";
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { restoreArchive } from "../utils/backup.js";

// Restores an encrypted backup (.tvbk) into an EMPTY database.
// Usage: `pnpm backup:restore <file>` (or `node dist/scripts/restoreBackup.js <file>`
// in the container), with MONGODB_URI pointing to the target database and
// BACKUP_ENCRYPTION_KEY set.
const main = async () => {
  const [file] = process.argv.slice(2);
  const { MONGODB_URI, BACKUP_ENCRYPTION_KEY } = process.env;
  if (!file || !MONGODB_URI || !BACKUP_ENCRYPTION_KEY) {
    console.error("Usage: pnpm backup:restore <file.tvbk>  (MONGODB_URI and BACKUP_ENCRYPTION_KEY must be set)");
    process.exit(1);
  }

  await mongoose.connect(MONGODB_URI);
  try {
    console.log("Restored documents per collection:", await restoreArchive(readFileSync(file), BACKUP_ENCRYPTION_KEY));
  } finally {
    await mongoose.disconnect();
  }
};

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
