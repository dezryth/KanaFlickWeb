import { mkdir } from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { resolveStoreConfig, type StoreConfig } from "./config";
import { SCHEMA_STATEMENTS } from "./schema";

export interface PlayerRecord {
  id: string;
  token_hash: string;
  name: string | null;
  name_key: string | null;
  tag: string | null;
  best_cpm: number | null;
  best_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface SprintRecord {
  id: string;
  player_id: string;
  token_hash: string;
  issued_at: number;
  expires_at: number;
  used_at: number | null;
}

interface RawRow {
  [key: string]: unknown;
}

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" || typeof value === "bigint") return Number(value);
  return Number.NaN;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = toNumber(value);
  return Number.isFinite(n) ? n : null;
}

function mapPlayer(row: RawRow): PlayerRecord {
  return {
    id: String(row.id),
    token_hash: String(row.token_hash),
    name: row.name === null || row.name === undefined ? null : String(row.name),
    name_key: row.name_key === null || row.name_key === undefined ? null : String(row.name_key),
    tag: row.tag === null || row.tag === undefined ? null : String(row.tag),
    best_cpm: toNullableNumber(row.best_cpm),
    best_at: toNullableNumber(row.best_at),
    created_at: toNumber(row.created_at),
    updated_at: toNumber(row.updated_at),
  };
}

function mapSprint(row: RawRow): SprintRecord {
  return {
    id: String(row.id),
    player_id: String(row.player_id),
    token_hash: String(row.token_hash),
    issued_at: toNumber(row.issued_at),
    expires_at: toNumber(row.expires_at),
    used_at: toNullableNumber(row.used_at),
  };
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: unknown; message?: unknown };
  if (candidate.code === "23505") return true;
  return typeof candidate.message === "string" && /UNIQUE constraint failed/i.test(candidate.message);
}

/** Converts `$1` placeholders to SQLite `?` and reorders repeated parameters. */
export function compileSqliteQuery(
  text: string,
  params: readonly unknown[] = [],
): { text: string; params: unknown[] } {
  const ordered: unknown[] = [];
  const compiled = text.replace(/\$(\d+)/g, (_match, index: string) => {
    const position = Number(index) - 1;
    if (!Number.isInteger(position) || position < 0 || position >= params.length) {
      throw new Error(`SQL placeholder $${index} is out of range`);
    }
    ordered.push(params[position]);
    return "?";
  });
  return { text: compiled, params: ordered };
}

export interface LeaderboardStore {
  readonly kind: "neon" | "sqlite";
  ensureSchema(): Promise<void>;
  saveReplay(code: string, payload: string): Promise<void>;
  readReplay(code: string): Promise<string | null>;
  getPlayerByTokenHash(tokenHash: string): Promise<PlayerRecord | null>;
  getPlayerById(id: string): Promise<PlayerRecord | null>;
  createPlayer(player: PlayerRecord): Promise<PlayerRecord>;
  /** Returns null when the (name_key, tag) pair is already taken. */
  updatePlayerName(params: {
    playerId: string;
    name: string;
    nameKey: string;
    tag: string;
    now: number;
  }): Promise<PlayerRecord | null>;
  createSprint(sprint: SprintRecord): Promise<void>;
  countSprintsSince(playerId: string, since: number): Promise<number>;
  /**
   * Deletes sprint rows issued before `cutoff` (older than the hourly rate
   * limit window). Optional for compatibility with custom stores/tests.
   */
  deleteSprintsIssuedBefore?(cutoff: number): Promise<number>;
  /** Atomically marks an unused, unexpired sprint as used for this player. */
  consumeSprint(params: { tokenHash: string; playerId: string; now: number }): Promise<SprintRecord | null>;
  /** Atomically updates best only when `cpm` beats the stored best. */
  recordBest(params: { country?: string; playerId: string; cpm: number; now: number }): Promise<PlayerRecord | null>;
  standings(playerId: string, country?: string): Promise<import("@/lib/leaderboard-client").Standings>;
  countries(): Promise<string[]>;
  getLeaderboard(limit: number, country?: string): Promise<Array<{ name: string; tag: string; cpm: number }>>;
  close(): Promise<void>;
}

const PLAYER_COLUMNS =
  "id, token_hash, name, name_key, tag, best_cpm, best_at, created_at, updated_at";
const SPRINT_COLUMNS = "id, player_id, token_hash, issued_at, expires_at, used_at";

type QueryExecutor = (text: string, params?: readonly unknown[]) => Promise<RawRow[]>;

function createSqlStore(kind: "neon" | "sqlite", execute: QueryExecutor, close: () => Promise<void>): LeaderboardStore {
  let schemaPromise: Promise<void> | null = null;

  const ensureSchema = (): Promise<void> => {
    if (!schemaPromise) {
      schemaPromise = (async () => {
        for (const statement of SCHEMA_STATEMENTS) {
          await execute(statement);
        }
      })().catch((error) => {
        schemaPromise = null;
        throw error;
      });
    }
    return schemaPromise;
  };

  const query = async (text: string, params: readonly unknown[] = []): Promise<RawRow[]> => {
    await ensureSchema();
    return execute(text, params);
  };

  return {
    kind,
    ensureSchema,
    close,

    async saveReplay(code, payload) {
      await query(`INSERT INTO ghost_replays (code, payload, created_at) VALUES ($1, $2, $3)
        ON CONFLICT (code) DO NOTHING`, [code, payload, Date.now()]);
    },

    async readReplay(code) {
      const rows = await query("SELECT payload FROM ghost_replays WHERE code = $1", [code]);
      return rows[0] ? String(rows[0].payload) : null;
    },

    async getPlayerByTokenHash(tokenHash) {
      const rows = await query(
        `SELECT ${PLAYER_COLUMNS} FROM leaderboard_players WHERE token_hash = $1`,
        [tokenHash],
      );
      return rows[0] ? mapPlayer(rows[0]) : null;
    },

    async getPlayerById(id) {
      const rows = await query(`SELECT ${PLAYER_COLUMNS} FROM leaderboard_players WHERE id = $1`, [id]);
      return rows[0] ? mapPlayer(rows[0]) : null;
    },

    async createPlayer(player) {
      const rows = await query(
        `INSERT INTO leaderboard_players (${PLAYER_COLUMNS})
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING ${PLAYER_COLUMNS}`,
        [
          player.id,
          player.token_hash,
          player.name,
          player.name_key,
          player.tag,
          player.best_cpm,
          player.best_at,
          player.created_at,
          player.updated_at,
        ],
      );
      return mapPlayer(rows[0]);
    },

    async updatePlayerName({ playerId, name, nameKey, tag, now }) {
      try {
        const rows = await query(
          `UPDATE leaderboard_players
           SET name = $1, name_key = $2, tag = $3, updated_at = $4
           WHERE id = $5
           RETURNING ${PLAYER_COLUMNS}`,
          [name, nameKey, tag, now, playerId],
        );
        return rows[0] ? mapPlayer(rows[0]) : null;
      } catch (error) {
        if (isUniqueViolation(error)) return null;
        throw error;
      }
    },

    async createSprint(sprint) {
      await query(
        `INSERT INTO leaderboard_sprints (${SPRINT_COLUMNS})
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          sprint.id,
          sprint.player_id,
          sprint.token_hash,
          sprint.issued_at,
          sprint.expires_at,
          sprint.used_at,
        ],
      );
    },

    async countSprintsSince(playerId, since) {
      const rows = await query(
        `SELECT COUNT(*) AS total
         FROM leaderboard_sprints
         WHERE player_id = $1 AND issued_at >= $2`,
        [playerId, since],
      );
      return toNumber(rows[0]?.total) || 0;
    },

    async deleteSprintsIssuedBefore(cutoff) {
      const rows = await query(
        `DELETE FROM leaderboard_sprints
         WHERE issued_at < $1
         RETURNING id`,
        [cutoff],
      );
      return rows.length;
    },

    async consumeSprint({ tokenHash, playerId, now }) {
      const rows = await query(
        `UPDATE leaderboard_sprints
         SET used_at = $1
         WHERE token_hash = $2
           AND player_id = $3
           AND used_at IS NULL
           AND expires_at > $1
         RETURNING ${SPRINT_COLUMNS}`,
        [now, tokenHash, playerId],
      );
      return rows[0] ? mapSprint(rows[0]) : null;
    },

    async recordBest({ playerId, cpm, now, country }) {
      if (country) {
        await query(
          `INSERT INTO leaderboard_country_scores (player_id, country, best_cpm, best_at)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (country, player_id) DO UPDATE
           SET best_cpm = excluded.best_cpm, best_at = excluded.best_at
           WHERE excluded.best_cpm > leaderboard_country_scores.best_cpm`,
          [playerId, country, cpm, now],
        );
      }
      const updated = await query(
        `UPDATE leaderboard_players
         SET best_cpm = $1, best_at = $2, updated_at = $2
         WHERE id = $3 AND (best_cpm IS NULL OR $1 > best_cpm)
         RETURNING ${PLAYER_COLUMNS}`,
        [cpm, now, playerId],
      );
      if (updated[0]) return mapPlayer(updated[0]);
      const rows = await query(`SELECT ${PLAYER_COLUMNS} FROM leaderboard_players WHERE id = $1`, [playerId]);
      return rows[0] ? mapPlayer(rows[0]) : null;
    },

    async standings(playerId, country) {
      // Rank before filtering by identity, using the same tie breaks as the public boards.
      const rows = await query(
        `SELECT * FROM (
           SELECT id, best_cpm, NULL AS code,
             ROW_NUMBER() OVER (ORDER BY best_cpm DESC, best_at ASC, id ASC) AS position_no
           FROM leaderboard_players WHERE best_cpm IS NOT NULL AND name IS NOT NULL AND tag IS NOT NULL
           UNION ALL
           SELECT player_id, best_cpm, country,
             ROW_NUMBER() OVER (ORDER BY best_cpm DESC, best_at ASC, player_id ASC)
           FROM leaderboard_country_scores WHERE country = $2
         ) AS ranked WHERE id = $1`,
        [playerId, country ?? null],
      );
      const global = rows.find(row => row.code === null);
      if (!global) throw new Error("Missing global standing");
      const local = rows.find(row => row.code === country);
      return {
        global: { rank: Number(global.position_no), cpm: Number(global.best_cpm) },
        country: local && country ? { code: country, rank: Number(local.position_no), cpm: Number(local.best_cpm) } : undefined,
      };
    },

    async countries() {
      const rows = await query("SELECT DISTINCT country FROM leaderboard_country_scores ORDER BY country");
      return rows.map(row => String(row.country));
    },

    async getLeaderboard(limit, country) {
      const rows = country ? await query(
        `SELECT p.name, p.tag, s.best_cpm FROM leaderboard_country_scores s
         JOIN leaderboard_players p ON p.id = s.player_id
         WHERE s.country = $1 ORDER BY s.best_cpm DESC, s.best_at ASC, p.id ASC LIMIT $2`,
        [country, limit],
      ) : await query(
        `SELECT name, tag, best_cpm
         FROM leaderboard_players
         WHERE best_cpm IS NOT NULL AND name IS NOT NULL AND tag IS NOT NULL
         ORDER BY best_cpm DESC, best_at ASC, id ASC
         LIMIT $1`,
        [limit],
      );
      return rows.flatMap((row) => {
        const cpm = toNumber(row.best_cpm);
        if (!Number.isFinite(cpm)) return [];
        return [{ name: String(row.name), tag: String(row.tag), cpm }];
      });
    },
  };
}

/** Production driver: Neon serverless Postgres over HTTPS. */
export function createNeonStore(databaseUrl: string): LeaderboardStore {
  const sql = neon(databaseUrl);
  const execute: QueryExecutor = async (text, params = []) => {
    const rows = await sql.query(text, params as unknown[]);
    return Array.isArray(rows) ? (rows as RawRow[]) : [];
  };
  return createSqlStore("neon", execute, async () => {});
}

/** Development/test driver: built-in Node SQLite (never used in production). */
export async function createSqliteStore(sqlitePath: string): Promise<LeaderboardStore> {
  if (sqlitePath !== ":memory:") {
    await mkdir(path.dirname(path.resolve(sqlitePath)), { recursive: true });
  }
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(sqlitePath);
  if (sqlitePath !== ":memory:") {
    try {
      db.exec("PRAGMA journal_mode = WAL");
    } catch {
      // WAL is a performance hint; the fallback still works without it.
    }
  }
  const execute: QueryExecutor = async (text, params = []) => {
    const compiled = compileSqliteQuery(text, params);
    const statement = db.prepare(compiled.text);
    return statement.all(...(compiled.params as Parameters<typeof statement.all>)) as RawRow[];
  };
  return createSqlStore("sqlite", execute, async () => {
    db.close();
  });
}

export async function createStoreFromConfig(config: StoreConfig): Promise<LeaderboardStore> {
  if (config.kind === "neon") {
    if (!config.databaseUrl) throw new Error("DATABASE_URL is required for Neon");
    return createNeonStore(config.databaseUrl);
  }
  return createSqliteStore(config.sqlitePath ?? ":memory:");
}

export async function createStoreFromEnv(env: Record<string, string | undefined> = process.env): Promise<LeaderboardStore> {
  return createStoreFromConfig(resolveStoreConfig(env));
}
