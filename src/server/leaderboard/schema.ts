/**
 * Canonical leaderboard DDL, mirrored in `db/schema.sql`.
 *
 * Every statement is valid in both Neon Postgres and SQLite, so the same
 * schema can be applied lazily by either driver.
 */
export const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS leaderboard_players (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    name TEXT,
    name_key TEXT,
    tag TEXT,
    best_cpm DOUBLE PRECISION,
    best_at BIGINT,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    CONSTRAINT leaderboard_players_name_tag_unique UNIQUE (name_key, tag),
    CONSTRAINT leaderboard_players_best_positive CHECK (best_cpm IS NULL OR best_cpm > 0)
  )`,
  `CREATE INDEX IF NOT EXISTS leaderboard_players_rank_idx
    ON leaderboard_players (best_cpm DESC, best_at ASC)
    WHERE best_cpm IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS leaderboard_sprints (
    id TEXT PRIMARY KEY,
    player_id TEXT NOT NULL REFERENCES leaderboard_players(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    issued_at BIGINT NOT NULL,
    expires_at BIGINT NOT NULL,
    used_at BIGINT,
    CONSTRAINT leaderboard_sprints_valid_window CHECK (expires_at > issued_at)
  )`,
  `CREATE INDEX IF NOT EXISTS leaderboard_sprints_player_issued_idx
    ON leaderboard_sprints (player_id, issued_at DESC)`,
  `CREATE INDEX IF NOT EXISTS leaderboard_sprints_issued_idx
    ON leaderboard_sprints (issued_at)`,
  `CREATE TABLE IF NOT EXISTS leaderboard_country_scores (
    player_id TEXT NOT NULL REFERENCES leaderboard_players(id) ON DELETE CASCADE,
    country TEXT NOT NULL,
    best_cpm DOUBLE PRECISION NOT NULL CHECK (best_cpm > 0),
    best_at BIGINT NOT NULL,
    PRIMARY KEY (country, player_id)
  )`,
  `CREATE INDEX IF NOT EXISTS leaderboard_country_rank_idx
    ON leaderboard_country_scores (country, best_cpm DESC, best_at ASC)`,
  `CREATE TABLE IF NOT EXISTS ghost_replays (
    code TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    created_at BIGINT NOT NULL
  )`,
];
