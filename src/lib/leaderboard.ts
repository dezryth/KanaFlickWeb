import { gradeForSpeed } from "./ranks";
import type { CpmRecord } from "./storage";

/**
 * Leaderboard seam for the future cloud launch.
 *
 * Today KanaFlick runs local-first: `createLocalProvider` serves the player's
 * top three from localStorage. When a backend exists, set
 * `NEXT_PUBLIC_LEADERBOARD_API_URL` and the app switches to `createRemoteProvider`
 * without touching the UI. Expected contract:
 *
 *   GET  {base}/scores?limit=50  ->  { entries: LeaderboardEntry[] }
 *   POST {base}/scores           ->  201 { entry: LeaderboardEntry } | 204
 *        body: { name, cpm, grade, date }
 *
 * Keep authentication / anti-cheat / rate limiting on the server side; the
 * client never sends anything more than a display name and a run summary.
 */

export interface LeaderboardEntry {
  id: string;
  name: string;
  cpm: number;
  grade: string;
  date: string;
  isYou?: boolean;
}

export interface LeaderboardSubmission {
  name: string;
  cpm: number;
  grade: string;
  date: string;
}

export interface LeaderboardProvider {
  kind: "local" | "remote";
  /** Human label for the board currently in use. */
  label: string;
  fetchTop(limit?: number): Promise<LeaderboardEntry[]>;
  submit(entry: LeaderboardSubmission): Promise<void>;
}

export interface LocalProviderDeps {
  getRecords: () => CpmRecord[];
  getNickname?: () => string;
}

/** Serves the local top three as leaderboard rows. Submissions are handled by storage.ts. */
export function createLocalProvider(deps: LocalProviderDeps): LeaderboardProvider {
  return {
    kind: "local",
    label: "This device",
    async fetchTop(limit = 3) {
      return deps
        .getRecords()
        .slice()
        .sort((a, b) => b.cpm - a.cpm)
        .slice(0, limit)
        .map((record, index) => ({
          id: `local-${index}-${record.date}`,
          name: deps.getNickname?.() || "You",
          cpm: record.cpm,
          grade: gradeForSpeed(record.cpm).grade,
          date: record.date,
          isYou: true,
        }));
    },
    async submit() {
      // Stored through recordRankedScore so the top-three status can be reported.
    },
  };
}

export function createRemoteProvider(baseUrl: string, fetchImpl: typeof fetch = fetch): LeaderboardProvider {
  const base = baseUrl.replace(/\/+$/, "");
  return {
    kind: "remote",
    label: "Global board",
    async fetchTop(limit = 50) {
      const response = await fetchImpl(`${base}/scores?limit=${encodeURIComponent(String(limit))}`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(`Leaderboard request failed (${response.status})`);
      const data = (await response.json()) as { entries?: unknown };
      if (!Array.isArray(data.entries)) throw new Error("Leaderboard response is missing entries");
      return (data.entries as LeaderboardEntry[]).filter(
        (entry) =>
          entry &&
          typeof entry.name === "string" &&
          typeof entry.cpm === "number" &&
          Number.isFinite(entry.cpm),
      );
    },
    async submit(entry: LeaderboardSubmission) {
      const response = await fetchImpl(`${base}/scores`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(entry),
        keepalive: true,
      });
      if (!response.ok) throw new Error(`Leaderboard submit failed (${response.status})`);
    },
  };
}

/**
 * Chooses the remote board when `NEXT_PUBLIC_LEADERBOARD_API_URL` is set,
 * otherwise the local board. Pass `remoteUrl` explicitly in tests.
 */
// Launch leaderboard client (server-timed sprints + tagged global board).
export { startSprint, finishSprint, getLeaderboard } from "./leaderboard-client";

export function resolveLeaderboardProvider(
  deps: LocalProviderDeps,
  remoteUrl: string | undefined = process.env.NEXT_PUBLIC_LEADERBOARD_API_URL,
  fetchImpl: typeof fetch = fetch,
): LeaderboardProvider {
  const url = remoteUrl?.trim();
  return url ? createRemoteProvider(url, fetchImpl) : createLocalProvider(deps);
}
