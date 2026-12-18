import { Router } from "express";
import { downloadBackup, getBackups, runBackupNow, updateBackupSettings } from "../controllers/backup.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const backupRouter = Router();

backupRouter.use(requireAuth);
// Configuration and the latest runs
backupRouter.get("/", asyncHandler(getBackups));
// `{ isEnabled }`: turns the nightly backup on or off
backupRouter.put("/settings", asyncHandler(updateBackupSettings));
// Backs up now and emails the archive
backupRouter.post("/", asyncHandler(runBackupNow));
// Downloads a fresh encrypted archive
backupRouter.get("/download", asyncHandler(downloadBackup));
