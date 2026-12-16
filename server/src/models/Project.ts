import { Schema, model } from "mongoose";

export enum ProjectStatus {
  STARTED = "started",
  ONGOING = "ongoing",
  DONE = "done",
}

// Drives which section of the public projects list a project appears in
export enum ProjectCategory {
  CLIENT = "client",
  DEMO = "demo",
  PERSONAL = "personal",
}

// A website is shown on a laptop and a phone, an app on phones only
export enum ProjectPlatform {
  WEB = "web",
  APP = "app",
}

const bilingualText = {
  fr: { type: String, required: true },
  en: { type: String, required: true },
};

const projectSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    image: { type: String, required: true },
    // Extra screenshots shown after the cover in the case study carousel
    gallery: { type: [String], default: [] },
    // Phone screenshots, matched by position with the cover + gallery so both screens change together
    mobileGallery: { type: [String], default: [] },
    platform: { type: String, enum: Object.values(ProjectPlatform), default: ProjectPlatform.WEB },
    // Project's own colour (#rrggbb), used for its tab in the projects list
    color: { type: String, match: /^#[0-9a-fA-F]{6}$/ },
    stack: { type: [String], default: [] },
    status: { type: String, enum: Object.values(ProjectStatus), default: ProjectStatus.STARTED },
    category: { type: String, enum: Object.values(ProjectCategory), default: ProjectCategory.PERSONAL },
    order: { type: Number, required: true, default: 0 },
    visible: { type: Boolean, default: true },
    liveLink: { type: String },
    githubLink: { type: String },
    appStoreLink: { type: String },
    playStoreLink: { type: String },
    tagline: bilingualText,
    role: bilingualText,
    timeline: bilingualText,
    overview: bilingualText,
    challenge: bilingualText,
    approach: bilingualText,
    features: {
      type: [
        {
          fr: { type: String, required: true },
          en: { type: String, required: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

export const Project = model("Project", projectSchema);
