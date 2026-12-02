// Writes a WebP copy next to each JPEG/PNG in public/images (photo.jpg -> photo.jpg.webp).
// nginx serves that copy instead of the original to browsers that accept WebP, at the
// same URL, so the database paths and the markup stay as they are.
// Run after adding or replacing an image: pnpm images:webp
import { readdir, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

// sharp is already installed for the API's uploads; reusing it avoids a second copy
const sharp = createRequire(import.meta.url)("../server/node_modules/sharp");

const root = path.resolve(import.meta.dirname, "../public/images");

const walk = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(entries.map((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])));
  return files.flat();
};

let saved = 0;
for (const file of await walk(root)) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue;
  const target = `${file}.webp`;
  const source = await stat(file);
  const existing = await stat(target).catch(() => null);
  if (existing && existing.mtimeMs >= source.mtimeMs) continue;

  // Screenshots (PNG) keep their sharp edges better near-lossless; photos take normal lossy
  const isPng = /\.png$/i.test(file);
  const buffer = await sharp(file)
    .webp(isPng ? { quality: 90, smartSubsample: true, effort: 6 } : { quality: 82, effort: 6 })
    .toBuffer();

  // Only worth serving when clearly lighter than the original
  if (buffer.length > source.size * 0.9) continue;
  await writeFile(target, buffer);
  saved += source.size - buffer.length;
  console.log(`${path.relative(root, file)}: ${Math.round(source.size / 1024)} -> ${Math.round(buffer.length / 1024)} KB`);
}
console.log(`Saved ${Math.round(saved / 1024)} KB`);
