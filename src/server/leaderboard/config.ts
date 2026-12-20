/** Timing, scoring and abuse limits for the global leaderboard. */

/** KanaFlick ranked sprint length (correct kana needed to finish). */
export const RANKED_KANA = 60;

/**
 * Maximum kana a ranked sprint can contain. The sprint ends after the word
 * that crosses 60 kana, so a run can have up to 59 kana before the final word
 * plus the longest dictionary word (10 kana).
 */
export const MAX_RANKED_KANA = 69;

/**
 * Hard human ceiling accepted by the server. Anything faster is not treated
 * as a plausible 10-key kana run even if the clock says it was fast enough.
 */
export const MAX_CPM = 600;

/** A 60-kana sprint cannot legitimately be completed faster than this. */
export const MIN_SPRINT_ELAPSED_MS = 1_500;

/** How long a server-issued sprint token remains valid before it expires. */
export const SPRINT_TOKEN_TTL_MS = 10 * 60 * 1_000;

/**
 * Small allowance for CPM rounding and clock granularity when comparing the
 * claimed CPM with the server-measured elapsed time.
 */
export const TIMING_GRACE = 1.05;

/**
 * Maximum extra server-measured time allowed beyond active typing: start and
 * finish network latency, client/UI overhead, and the player's delay before
 * the first keystroke. Together with MAX_RANKED_KANA this caps how long a
 * sprint can sit open before a high-CPM claim, so waiting arbitrarily long
 * and then submitting 600 CPM is rejected.
 */
export const MAX_SPRINT_OVERHEAD_MS = 15_000;

/**
 * Sprint rows older than this cannot affect the hourly start rate limit and
 * may be deleted safely. Sprint tokens expire after 10 minutes, so every row
 * older than this window is already expired.
 */
export const SPRINT_CLEANUP_RETENTION_MS = 60 * 60 * 1_000;

/** Minimum time between opportunistic sprint-row cleanup runs per service. */
export const SPRINT_CLEANUP_INTERVAL_MS = 15 * 60 * 1_000;

export const DEFAULT_LEADERBOARD_LIMIT = 50;
export const MAX_LEADERBOARD_LIMIT = 100;

export const PLAYER_COOKIE_NAME = "kf_lb_player";
/** 365 days; browsers cap persistence at 400 days. */
export const PLAYER_COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

export interface LeaderboardLimits {
  /** Sprint starts allowed per player in a rolling minute. */
  startPerMinute: number;
  /** Sprint starts allowed per player in a rolling hour. */
  startPerHour: number;
  /** Sprint starts allowed per client IP in a rolling minute (best effort). */
  ipStartsPerMinute: number;
  /** Finish attempts allowed per client IP in a rolling minute (best effort). */
  ipFinishesPerMinute: number;
}

export const DEFAULT_LEADERBOARD_LIMITS: LeaderboardLimits = {
  startPerMinute: 12,
  startPerHour: 120,
  ipStartsPerMinute: 60,
  ipFinishesPerMinute: 120,
};

export type StoreKind = "neon" | "sqlite";

export class LeaderboardConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LeaderboardConfigError";
  }
}

export interface StoreConfig {
  kind: StoreKind;
  databaseUrl?: string;
  sqlitePath?: string;
}

/**
 * Chooses the persistence backend from the environment.
 *
 * Rules:
 *  - `DATABASE_URL` set -> Neon Postgres (all environments).
 *  - otherwise development/test -> local SQLite fallback.
 *  - otherwise production -> throw; SQLite is never used in production.
 */
export function resolveStoreConfig(env: Record<string, string | undefined> = process.env): StoreConfig {
  const databaseUrl = env.DATABASE_URL?.trim();
  if (databaseUrl) {
    return { kind: "neon", databaseUrl };
  }

  if (env.NODE_ENV === "production") {
    throw new LeaderboardConfigError(
      "DATABASE_URL is required for the global leaderboard in production (Neon Postgres)",
    );
  }

  const sqlitePath =
    env.LEADERBOARD_SQLITE_PATH?.trim() ||
    (env.NODE_ENV === "test" ? ":memory:" : ".next/leaderboard-dev.sqlite");

  return { kind: "sqlite", sqlitePath };
}
