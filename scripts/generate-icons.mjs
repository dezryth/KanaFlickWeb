import { readFile, mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const iconsDir = path.join(root, "public", "icons");
await mkdir(iconsDir, { recursive: true });

const standard = await readFile(path.join(iconsDir, "icon.svg"));
const maskable = await readFile(path.join(iconsDir, "icon-maskable.svg"));

const targets = [
  { src: maskable, name: "icon-maskable-192.png", size: 192 },
  { src: maskable, name: "icon-maskable-512.png", size: 512 },
  { src: standard, name: "icon-192.png", size: 192 },
  { src: standard, name: "icon-512.png", size: 512 },
  { src: standard, name: "icon-1024.png", size: 1024 },
  { src: standard, name: "apple-touch-icon.png", size: 180, flatten: true },
  { src: standard, name: "favicon-32.png", size: 32, flatten: true },
  { src: standard, name: "favicon-16.png", size: 16, flatten: true },
];

for (const t of targets) {
  let pipeline = sharp(t.src, { density: 384 }).resize(t.size, t.size, { fit: "contain" });
  if (t.flatten) pipeline = pipeline.flatten({ background: "#BB402A" });
  await pipeline.png().toFile(path.join(iconsDir, t.name));
  console.log(`✓ ${t.name}`);
}

await copyFile(path.join(iconsDir, "favicon-32.png"), path.join(root, "src", "app", "icon.png"));
await copyFile(path.join(iconsDir, "apple-touch-icon.png"), path.join(root, "src", "app", "apple-icon.png"));
console.log("✓ src/app/icon.png, src/app/apple-icon.png");
