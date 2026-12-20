import { resolveShare } from "@/server/replays";
import { renderResultOg, resultOgFromPayload } from "@/lib/og";


export const alt = "KanaFlick free sprint result card — can you flick faster?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const payload = await resolveShare(code);
  return renderResultOg(resultOgFromPayload(payload, code));
}
