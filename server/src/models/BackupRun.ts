import { Schema, model } from "mongoose";

export enum BackupStatus {
  SUCCESS = "success",
  FAILED = "failed",
}

export enum BackupTrigger {
  // The nightly job
  SCHEDULED = "scheduled",
  // Started from the dashboard
  MANUAL = "manual",
}

// History of database backups, shown in the dashboard. The archive itself is
// never stored: it is emailed (see utils/backup.ts)
const backupRunSchema = new Schema(
  {
    status: { type: String, enum: Object.values(BackupStatus), required: true },
    trigger: { type: String, enum: Object.values(BackupTrigger), required: true },
    // Inbox the archive was sent to
    recipient: { type: String },
    // e.g. "portfolio-2026-12-18.tvbk", absent when the run failed before sending
    filename: { type: String },
    documentCount: { type: Number, min: 0 },
    sizeBytes: { type: Number, min: 0 },
    error: { type: String },
    // Admin who started a manual run
    user: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

backupRunSchema.index({ createdAt: -1 });

export const BackupRun = model("BackupRun", backupRunSchema);
