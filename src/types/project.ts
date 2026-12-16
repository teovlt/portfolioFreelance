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

export type LocalizedText = {
  fr: string;
  en: string;
};

export type Project = {
  _id: string;
  slug: string;
  title: string;
  image: string;
  gallery?: string[];
  // Phone screenshots, matched by position with the cover + gallery
  mobileGallery?: string[];
  platform?: ProjectPlatform;
  color?: string;
  stack: string[];
  status: ProjectStatus;
  category: ProjectCategory;
  order: number;
  visible: boolean;
  liveLink?: string;
  githubLink?: string;
  appStoreLink?: string;
  playStoreLink?: string;
  tagline: LocalizedText;
  role: LocalizedText;
  timeline: LocalizedText;
  overview: LocalizedText;
  challenge: LocalizedText;
  approach: LocalizedText;
  features: LocalizedText[];
  createdAt: string;
  updatedAt: string;
};

// `order` is set from the admin list (reorder), never from the project form
export type ProjectInput = Omit<Project, "_id" | "createdAt" | "updatedAt" | "order">;
