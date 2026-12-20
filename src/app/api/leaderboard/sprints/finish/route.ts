import { handleFinishSprint } from "../../../../../server/leaderboard/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return handleFinishSprint(request);
}
