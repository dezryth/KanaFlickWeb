import { handleGetLeaderboard } from "../../../server/leaderboard/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleGetLeaderboard(request);
}
