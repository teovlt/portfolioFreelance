import type { Post } from "@/types/content";

// Past this age the latest post makes the site look abandoned rather than
// active, so the "Derniers posts" section hides itself
export const POST_MAX_AGE_DAYS = 90;
export const POSTS_SHOWN = 3;

export const byNewest = (a: Post, b: Post) => b.publishedAt.localeCompare(a.publishedAt);

export const isRecent = (post: Post, now = Date.now()) =>
  now - new Date(post.publishedAt).getTime() <= POST_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
