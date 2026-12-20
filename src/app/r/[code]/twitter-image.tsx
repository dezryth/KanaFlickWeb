import { renderResultOg, resultOgFromPayload } from "@/lib/og";
import { decodeShareCode } from "@/lib/share";

export const alt = "KanaFlick free sprint result card — can you flick faster?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const payload = decodeShareCode(code);
  return renderResultOg(resultOgFromPayload(payload, code));
}
