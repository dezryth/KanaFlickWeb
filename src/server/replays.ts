import { cache } from "react";
import { createHash } from "node:crypto";
import { decodeShareCode } from "@/lib/share";
import { createSqliteStore, createStoreFromEnv, type LeaderboardStore } from "./leaderboard/store";

let store: Promise<LeaderboardStore> | undefined;
function replayStore() {
  store ??= (process.env.KANAFLICK_E2E_REPLAYS === "1" && !process.env.VERCEL
    ? createSqliteStore(".next/e2e-replays.sqlite")
    : createStoreFromEnv()).catch(error => {
      store = undefined;
      throw error;
    });
  return store;
}

// Repeated taps and retries resolve to the same immutable replay.
export async function saveReplay(packed: string) {
  const code = "g-" + createHash("sha256").update(packed).digest("base64url").slice(0, 12);
  await (await replayStore()).saveReplay(code, packed);
  return code;
}

export const resolveShare = cache(async (code: string) => {
  if (!/^g-[A-Za-z0-9_-]{12}$/.test(code)) return decodeShareCode(code);
  const packed = await (await replayStore()).readReplay(code);
  return packed ? decodeShareCode(packed) : null;
});
