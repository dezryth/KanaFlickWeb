import { describe, expect, it } from "vitest";
import {
  LeaderboardConfigError,
  PLAYER_COOKIE_MAX_AGE_SECONDS,
  PLAYER_COOKIE_NAME,
  resolveStoreConfig,
} from "./config";
import { createNeonStore, createStoreFromConfig } from "./store";

describe("leaderboard storage configuration", () => {
  it("uses Neon whenever DATABASE_URL is set", () => {
    expect(resolveStoreConfig({ DATABASE_URL: " postgres://neon.example/db " })).toEqual({
      kind: "neon",
      databaseUrl: "postgres://neon.example/db",
    });
  });

  it("falls back to SQLite in development and test only", () => {
    expect(resolveStoreConfig({ NODE_ENV: "development" })).toEqual({
      kind: "sqlite",
      sqlitePath: ".next/leaderboard-dev.sqlite",
    });
    expect(resolveStoreConfig({ NODE_ENV: "test" })).toEqual({
      kind: "sqlite",
      sqlitePath: ":memory:",
    });
    expect(
      resolveStoreConfig({
        NODE_ENV: "development",
        LEADERBOARD_SQLITE_PATH: "/tmp/kf-test.sqlite",
      }),
    ).toEqual({ kind: "sqlite", sqlitePath: "/tmp/kf-test.sqlite" });
  });

  it("refuses to use the SQLite fallback in production", () => {
    expect(() => resolveStoreConfig({ NODE_ENV: "production" })).toThrow(LeaderboardConfigError);
    expect(() =>
      resolveStoreConfig({
        NODE_ENV: "production",
        LEADERBOARD_SQLITE_PATH: ".next/leaderboard-dev.sqlite",
      }),
    ).toThrow(/DATABASE_URL/);
    expect(
      resolveStoreConfig({
        NODE_ENV: "production",
        DATABASE_URL: "postgres://neon.example/db",
      }).kind,
    ).toBe("neon");
  });

  it("constructs a lazy Neon store without connecting during construction", () => {
    const store = createNeonStore("postgresql://user:pass@ep-test.us-east-2.aws.neon.tech/kanaflick");
    expect(store.kind).toBe("neon");
  });

  it("creates the local SQLite fallback when selected", async () => {
    const store = await createStoreFromConfig({ kind: "sqlite", sqlitePath: ":memory:" });
    expect(store.kind).toBe("sqlite");
    await store.ensureSchema();
    expect(await store.getLeaderboard(10)).toEqual([]);
    await store.close();
  });

  it("documents persistent cookie constants", () => {
    expect(PLAYER_COOKIE_NAME).toBe("kf_lb_player");
    expect(PLAYER_COOKIE_MAX_AGE_SECONDS).toBeGreaterThanOrEqual(365 * 24 * 60 * 60);
  });
});
