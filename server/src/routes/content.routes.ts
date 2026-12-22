import { Experience } from "../models/Experience.js";
import { Faq } from "../models/Faq.js";
import { Package } from "../models/Package.js";
import { Photo } from "../models/Photo.js";
import { Post } from "../models/Post.js";
import { Social } from "../models/Social.js";
import { createCrudRouter } from "../utils/crudRouter.js";

export const socialRouter = createCrudRouter(Social, { publicFilter: { visible: true } });
export const photoRouter = createCrudRouter(Photo, { publicFilter: { visible: true } });
export const packageRouter = createCrudRouter(Package, { publicFilter: { visible: true } });
export const experienceRouter = createCrudRouter(Experience, { publicFilter: { visible: true } });
export const faqRouter = createCrudRouter(Faq, { publicFilter: { visible: true } });
// Newest first: the site shows the latest few and hides the section once they get old
export const postRouter = createCrudRouter(Post, { publicFilter: { visible: true }, sort: { publishedAt: -1 } });
