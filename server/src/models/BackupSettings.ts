import { Schema, model } from "mongoose";

// Singleton: whether the nightly backup is sent, chosen from the dashboard.
// The secrets (encryption key, Resend key) stay in the server's environment
const backupSettingsSchema = new Schema(
  {
    isEnabled: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const BackupSettings = model("BackupSettings", backupSettingsSchema);
