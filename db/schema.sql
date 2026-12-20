-- KanaFlick global leaderboard schema.
--
-- The DDL is intentionally portable between Neon Postgres (production) and
-- the local SQLite fallback used in development and tests. The server also
-- applies these statements lazily on first use, so this file documents the
-- canonical shape and can be run manually in the Neon SQL editor.
--
-- Security notes:
--   * `token_hash` columns store SHA-256 hashes of random cookie / sprint
--     tokens. Raw tokens are never persisted.
--   * `name_key` is the lower-cased, Unicode-normalised display name used to
--     scope the per-name unique tag: duplicate names must have different tags.
--   * Each sprint token may be consumed once (`used_at`), and players only
--     ever store their single best CPM.
--   * Sprint rows are periodically pruned once they are older than the
--     one-hour per-player start-rate-limit window (and therefore expired).
--     The `issued_at` index keeps that cleanup bounded and cheap.

CREATE TABLE IF NOT EXISTS leaderboard_players (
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
);

CREATE INDEX IF NOT EXISTS leaderboard_players_rank_idx
  ON leaderboard_players (best_cpm DESC, best_at ASC)
  WHERE best_cpm IS NOT NULL;

CREATE TABLE IF NOT EXISTS leaderboard_sprints (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES leaderboard_players(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  issued_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  used_at BIGINT,
  CONSTRAINT leaderboard_sprints_valid_window CHECK (expires_at > issued_at)
);

CREATE INDEX IF NOT EXISTS leaderboard_sprints_player_issued_idx
  ON leaderboard_sprints (player_id, issued_at DESC);

CREATE INDEX IF NOT EXISTS leaderboard_sprints_issued_idx
  ON leaderboard_sprints (issued_at);

CREATE TABLE IF NOT EXISTS leaderboard_country_scores (
    player_id TEXT NOT NULL REFERENCES leaderboard_players(id) ON DELETE CASCADE,
    country TEXT NOT NULL,
    best_cpm DOUBLE PRECISION NOT NULL CHECK (best_cpm > 0),
    best_at BIGINT NOT NULL,
    PRIMARY KEY (country, player_id)
  );

CREATE INDEX IF NOT EXISTS leaderboard_country_rank_idx
    ON leaderboard_country_scores (country, best_cpm DESC, best_at ASC);

CREATE TABLE IF NOT EXISTS ghost_replays (
  code TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  created_at BIGINT NOT NULL
);
