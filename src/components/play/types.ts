export interface LeaderboardRow {
  name: string;
  cpm: number;
}

export type LeaderboardStatus = "loading" | "ready" | "error";

export type UnrankedReason = "offline" | "paused" | "start-failed" | "early";

export interface UnrankedInfo {
  reason: UnrankedReason;
  message: string;
}

/** Live leaderboard state for an in-progress sprint. */
export type RunSyncState =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "ranked" }
  | { kind: "unranked"; reason: UnrankedReason; message: string };

/** Outcome shown on the results screen after a finished sprint. */
export type SprintOutcome =
  | { kind: "race" }
  | { kind: "synced"; standings?: import("@/lib/leaderboard-client").Standings }
  | { kind: "unranked"; reason: UnrankedReason; message: string }
  | { kind: "error"; message: string };
