import {
  DEFAULT_LEADERBOARD_LIMIT,
  DEFAULT_LEADERBOARD_LIMITS,
  MAX_CPM,
  MAX_LEADERBOARD_LIMIT,
  MIN_SPRINT_ELAPSED_MS,
  SPRINT_CLEANUP_INTERVAL_MS,
  SPRINT_CLEANUP_RETENTION_MS,
  SPRINT_TOKEN_TTL_MS,
  TIMING_GRACE,
  type LeaderboardLimits,
} from "./config";
import { SlidingWindowLimiter } from "./rate-limit";
import {
  formatLeaderboardName,
  generateId,
  generateSecureToken,
  generateTag,
  hashToken,
  isPlausibleToken,
  isValidTag,
  nameKeyFor,
  sanitizeDisplayName,
  validateSprintScore,
} from "./security";
import type { LeaderboardStore, PlayerRecord } from "./store";

export class LeaderboardError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "LeaderboardError";
    this.status = status;
    this.code = code;
  }
}

export interface LeaderboardEntry {
  name: string;
  cpm: number;
}

export interface StartSprintResult {
  /** Single-use run token; sent back to finishSprint. */
  token: string;
  /** Server clock time (epoch ms) when the run token expires. */
  expiresAt: number;
  /** Set only when a brand-new anonymous player cookie was issued. */
  cookieToken?: string;
  /** Public display name including the player's unique tag. */
  name: string;
}

export interface LeaderboardServiceOptions {
  store: LeaderboardStore;
  now?: () => number;
  limits?: Partial<LeaderboardLimits>;
  tokenGenerator?: () => string;
  tagGenerator?: () => string;
  idGenerator?: () => string;
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const TAG_RETRY_ATTEMPTS = 8;

export class LeaderboardService {
  private readonly store: LeaderboardStore;
  private readonly now: () => number;
  private readonly limits: LeaderboardLimits;
  private readonly tokenGenerator: () => string;
  private readonly tagGenerator: () => string;
  private readonly idGenerator: () => string;
  private readonly ipStartLimiter: SlidingWindowLimiter;
  private readonly ipFinishLimiter: SlidingWindowLimiter;
  private lastSprintCleanupAt: number | null = null;

  constructor(options: LeaderboardServiceOptions) {
    this.store = options.store;
    this.now = options.now ?? (() => Date.now());
    this.limits = { ...DEFAULT_LEADERBOARD_LIMITS, ...(options.limits ?? {}) };
    this.tokenGenerator = options.tokenGenerator ?? generateSecureToken;
    this.tagGenerator = options.tagGenerator ?? (() => generateTag());
    this.idGenerator = options.idGenerator ?? generateId;
    this.ipStartLimiter = new SlidingWindowLimiter({
      limit: this.limits.ipStartsPerMinute,
      windowMs: MINUTE_MS,
      now: this.now,
    });
    this.ipFinishLimiter = new SlidingWindowLimiter({
      limit: this.limits.ipFinishesPerMinute,
      windowMs: MINUTE_MS,
      now: this.now,
    });
  }

  async close(): Promise<void> {
    await this.store.close();
  }

  countries() {
    return this.store.countries();
  }

  async getLeaderboard(limit: number = DEFAULT_LEADERBOARD_LIMIT, country?: string): Promise<LeaderboardEntry[]> {
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LEADERBOARD_LIMIT) {
      throw new LeaderboardError(
        400,
        "invalid_request",
        `limit must be an integer between 1 and ${MAX_LEADERBOARD_LIMIT}`,
      );
    }
    const rows = await this.store.getLeaderboard(limit, country);
    return rows.map((row) => ({
      name: formatLeaderboardName(row.name, row.tag),
      cpm: row.cpm,
    }));
  }

  async startSprint(input: {
    cookieToken: string | null;
    name: unknown;
    ip?: string;
  }): Promise<StartSprintResult> {
    const ipKey = `start:${input.ip?.trim() || "unknown"}`;
    if (!this.ipStartLimiter.allow(ipKey)) {
      throw new LeaderboardError(429, "rate_limited", "Too many sprint starts from this address. Try again shortly.");
    }

    const displayName = sanitizeDisplayName(input.name);
    if (displayName === null) {
      throw new LeaderboardError(400, "invalid_name", "name must be a string");
    }

    const now = this.now();
    let cookieToken: string | undefined;
    let player: PlayerRecord | null = null;

    if (isPlausibleToken(input.cookieToken)) {
      player = await this.store.getPlayerByTokenHash(hashToken(input.cookieToken));
    }

    if (!player) {
      const newCookieToken = this.tokenGenerator();
      player = await this.store.createPlayer({
        id: this.idGenerator(),
        token_hash: hashToken(newCookieToken),
        name: null,
        name_key: null,
        tag: null,
        best_cpm: null,
        best_at: null,
        created_at: now,
        updated_at: now,
      });
      cookieToken = newCookieToken;
    }

    const startsLastMinute = await this.store.countSprintsSince(player.id, now - MINUTE_MS);
    if (startsLastMinute >= this.limits.startPerMinute) {
      throw new LeaderboardError(429, "rate_limited", "Too many sprints started. Please wait a moment.");
    }
    const startsLastHour = await this.store.countSprintsSince(player.id, now - HOUR_MS);
    if (startsLastHour >= this.limits.startPerHour) {
      throw new LeaderboardError(429, "rate_limited", "Hourly sprint limit reached. Try again later.");
    }

    player = await this.assignName(player, displayName, now);
    await this.maybeCleanupSprints(now);

    const runToken = this.tokenGenerator();
    const expiresAt = now + SPRINT_TOKEN_TTL_MS;
    await this.store.createSprint({
      id: this.idGenerator(),
      player_id: player.id,
      token_hash: hashToken(runToken),
      issued_at: now,
      expires_at: expiresAt,
      used_at: null,
    });

    return {
      token: runToken,
      expiresAt,
      cookieToken,
      name: formatLeaderboardName(player.name ?? displayName, player.tag ?? "----"),
    };
  }

  async finishSprint(input: {
    cookieToken: string | null;
    token: unknown;
    cpm: unknown;
    country?: string;
    review?: boolean;
    ip?: string;
  }) {
    const ipKey = `finish:${input.ip?.trim() || "unknown"}`;
    if (!this.ipFinishLimiter.allow(ipKey)) {
      throw new LeaderboardError(429, "rate_limited", "Too many score submissions from this address.");
    }

    if (!isPlausibleToken(input.cookieToken)) {
      throw new LeaderboardError(401, "invalid_session", "Start a sprint before submitting a score.");
    }
    const player = await this.store.getPlayerByTokenHash(hashToken(input.cookieToken));
    if (!player) {
      throw new LeaderboardError(401, "invalid_session", "Start a sprint before submitting a score.");
    }

    if (!isPlausibleToken(input.token)) {
      throw new LeaderboardError(400, "invalid_sprint", "Invalid sprint token.");
    }
    if (typeof input.cpm !== "number" || !Number.isFinite(input.cpm) || input.cpm <= 0) {
      throw new LeaderboardError(400, "invalid_request", "cpm must be a positive finite number");
    }

    const now = this.now();
    // Consume first so a token can never be replayed, even if the score below
    // fails validation.
    const sprint = await this.store.consumeSprint({
      tokenHash: hashToken(input.token),
      playerId: player.id,
      now,
    });
    if (!sprint) {
      throw new LeaderboardError(
        400,
        "invalid_sprint",
        "Sprint token is invalid, already used, expired, or belongs to another player.",
      );
    }

    const elapsedMs = now - sprint.issued_at;
    const validated = validateSprintScore({
      cpm: input.cpm,
      elapsedMs,
      minElapsedMs: MIN_SPRINT_ELAPSED_MS,
      maxCpm: MAX_CPM,
      grace: TIMING_GRACE,
    });
    if (!validated) {
      throw new LeaderboardError(
        422,
        "implausible_score",
        "Score was rejected: CPM is not plausible for the server-measured sprint time.",
      );
    }

    await this.store.recordBest({ playerId: player.id, cpm: input.cpm, now, country: input.country });
    // Bulk IME commits can be legitimate. Flag for human review only.
    if (input.review) console.warn("[fair-play] review sprint", { playerId: player.id, cpm: input.cpm });
    // A failed rank lookup must not turn an already saved sprint into a sync error.
    return this.store.standings(player.id, input.country).catch(() => undefined);
  }

  private async assignName(player: PlayerRecord, name: string, now: number): Promise<PlayerRecord> {
    const nameKey = nameKeyFor(name);

    // Keep the existing tag while the name is unchanged (including casing).
    if (player.name_key === nameKey && player.tag) {
      if (player.name === name) return player;
      const updated = await this.store.updatePlayerName({
        playerId: player.id,
        name,
        nameKey,
        tag: player.tag,
        now,
      });
      if (updated) return updated;
    }

    for (let attempt = 0; attempt < TAG_RETRY_ATTEMPTS; attempt += 1) {
      const candidate = this.tagGenerator().toUpperCase();
      const tag = isValidTag(candidate) ? candidate : generateTag();
      const updated = await this.store.updatePlayerName({
        playerId: player.id,
        name,
        nameKey,
        tag,
        now,
      });
      if (updated) return updated;
    }

    throw new LeaderboardError(503, "tag_unavailable", "Could not allocate a unique name tag. Please retry.");
  }

  /**
   * Best-effort, throttled deletion of sprint rows that are beyond both the
   * token TTL and the one-hour rate-limit window. Runs at most once per
   * SPRINT_CLEANUP_INTERVAL_MS per service instance so requests stay cheap
   * while the sprint table remains bounded.
   */
  private async maybeCleanupSprints(now: number): Promise<void> {
    const deleteBefore = this.store.deleteSprintsIssuedBefore;
    if (!deleteBefore) return;
    if (
      this.lastSprintCleanupAt !== null &&
      now - this.lastSprintCleanupAt < SPRINT_CLEANUP_INTERVAL_MS
    ) {
      return;
    }
    this.lastSprintCleanupAt = now;
    try {
      await deleteBefore.call(this.store, now - SPRINT_CLEANUP_RETENTION_MS);
    } catch (error) {
      console.error("[leaderboard] sprint cleanup failed", error);
    }
  }
}

export async function createLeaderboardService(options: LeaderboardServiceOptions): Promise<LeaderboardService> {
  await options.store.ensureSchema();
  return new LeaderboardService(options);
}
