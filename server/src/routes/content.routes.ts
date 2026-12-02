import { Experience } from "../models/Experience.js";
import { Faq } from "../models/Faq.js";
import { Package } from "../models/Package.js";
import { Photo } from "../models/Photo.js";
import { Social } from "../models/Social.js";
import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { requireAuth } from "../middleware/auth.middleware.js";
import { HttpError } from "../middleware/error.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createCrudRouter } from "../utils/crudRouter.js";

export const socialRouter = createCrudRouter(Social, { publicFilter: { visible: true } });
// The hero photo is listed even when hidden from the About carousel, so a portrait
// can sit in the hero without joining the carousel (the About section filters on `visible`)
export const photoRouter = Router();

// Picks the hero photo, or clears it with { hero: false }. Declared before the CRUD
// routes so "/:id/hero" isn't caught by "/:id"; keeps a single hero photo at most
photoRouter.put(
  "/:id/hero",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) throw new HttpError(400, "Invalid id");
    const hero = req.body?.hero !== false;
    if (hero) await Photo.updateMany({ _id: { $ne: req.params.id } }, { $set: { hero: false } });
    const doc = await Photo.findByIdAndUpdate(req.params.id, { $set: { hero } }, { new: true });
    if (!doc) throw new HttpError(404, "Not found");
    res.json(await Photo.find().sort({ order: 1, createdAt: -1 }));
  }),
);

photoRouter.use(createCrudRouter(Photo, { publicFilter: { $or: [{ visible: true }, { hero: true }] } }));
export const packageRouter = createCrudRouter(Package, { publicFilter: { visible: true } });
export const experienceRouter = createCrudRouter(Experience, { publicFilter: { visible: true } });
export const faqRouter = createCrudRouter(Faq, { publicFilter: { visible: true } });
