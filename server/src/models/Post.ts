import { Schema, model } from "mongoose";
import { displayFields, optionalBilingualText } from "./shared.js";

// LinkedIn posts shown in the "Derniers posts" section. LinkedIn offers no API
// to read one's own posts, so each one is added by hand from the admin: its
// link, an excerpt and an optional picture. A post is usually written in one
// language; the site falls back to the other when one is empty.
const postSchema = new Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
      match: [/^https:\/\/([a-z]+\.)?linkedin\.com\//, "Must be a linkedin.com link"],
    },
    excerpt: optionalBilingualText,
    image: { type: String, default: "" },
    publishedAt: { type: Date, required: true },
    ...displayFields,
  },
  { timestamps: true },
);

// A nested object has no schema path of its own to validate, so check both
// languages together before saving
postSchema.pre("validate", function (next) {
  if (!this.excerpt?.fr && !this.excerpt?.en) this.invalidate("excerpt", "An excerpt is required in at least one language");
  next();
});

export const Post = model("Post", postSchema);
