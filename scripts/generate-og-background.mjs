import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * Builds the 1200×630 paper + sunburst backdrop used by every OG image.
 * Kept as a PNG so Satori only has to paint text and panels on top of it.
 */
const W = 1200;
const H = 630;
const cx = 1000;
const cy = 110;
const R = 1500;

const rays = [];
const count = 30;
for (let i = 0; i < count; i++) {
  const a0 = ((i * 360) / count - 90) * (Math.PI / 180);
  const a1 = ((i * 360) / count - 90 + 180 / count) * (Math.PI / 180);
  const x0 = cx + R * Math.cos(a0);
  const y0 = cy + R * Math.sin(a0);
  const x1 = cx + R * Math.cos(a1);
  const y1 = cy + R * Math.sin(a1);
  const fill = i % 2 === 0 ? "#FFD28B" : "#FFE2AE";
  rays.push(`<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${fill}" opacity="${i % 2 === 0 ? 0.72 : 0.55}"/>`);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000"/>
      <stop offset="0.42" stop-color="#000"/>
      <stop offset="0.62" stop-color="#fff"/>
      <stop offset="1" stop-color="#fff"/>
    </linearGradient>
    <mask id="rayMask">
      <rect width="${W}" height="${H}" fill="url(#fade)"/>
    </mask>
    <radialGradient id="warm" cx="82%" cy="20%" r="75%">
      <stop offset="0" stop-color="#FFE1AE" stop-opacity="0.55"/>
      <stop offset="0.65" stop-color="#F8F1E5" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#F8F1E5"/>
  <rect width="${W}" height="${H}" fill="url(#warm)"/>
  <g mask="url(#rayMask)">${rays.join("")}</g>
  <circle cx="70" cy="640" r="230" fill="none" stroke="#FFD28B" stroke-width="26" opacity="0.38"/>
  <circle cx="1210" cy="590" r="180" fill="none" stroke="#BB402A" stroke-width="22" opacity="0.07"/>
  <path d="M0 612 H1200" stroke="#17203A" stroke-opacity="0.08" stroke-width="2"/>
</svg>`;

const outDir = path.join(process.cwd(), "public", "og");
await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, "background.svg"), svg);
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(outDir, "background.png"));
console.log("✓ public/og/background.png");
