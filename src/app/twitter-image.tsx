import { renderHomeOg } from "@/lib/og";

export const alt = "KanaFlick — Flick kana. Chase the sun. The 10-key kana typing game for Japanese learners.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";

export default async function Image() {
  return renderHomeOg();
}
