import { decodeShareCode } from "@/lib/share";
import { getClientIp, handleError, isAllowedOrigin, readJsonBody } from "@/server/leaderboard/http";
import { SlidingWindowLimiter } from "@/server/leaderboard/rate-limit";
import { saveReplay } from "@/server/replays";

const limiter = new SlidingWindowLimiter({ limit: 20, windowMs: 60000 });

export async function POST(request: Request) {
  try {
    if (!isAllowedOrigin(request)) return new Response(null, { status: 403 });
    if (!limiter.allow(getClientIp(request))) return new Response(null, { status: 429 });
    const data = await readJsonBody(request, 2048) as { packed?: unknown } | null;
    const packed = data?.packed;
    if (typeof packed !== "string" || !decodeShareCode(packed)?.ghost) {
      return new Response(null, { status: 400 });
    }
    return Response.json({ code: await saveReplay(packed) }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
