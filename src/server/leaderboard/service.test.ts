import { describe, expect, it } from "vitest";
import { hashToken, isPlausibleToken, TAG_LENGTH } from "./security";
import {
  createLeaderboardService,
  LeaderboardError,
  LeaderboardService,
  type LeaderboardServiceOptions,
} from "./service";
import { createSqliteStore, type LeaderboardStore } from "./store";

const TAG_PATTERN = new RegExp(`^[A-HJ-NP-Z2-9]{${TAG_LENGTH}}$`);

async function makeService(
  overrides: Partial<LeaderboardServiceOptions> = {},
): Promise<{ service: LeaderboardService; store: LeaderboardStore; advance: (ms: number) => void; now: () => number }> {
  let current = Date.UTC(2026, 0, 1, 12, 0, 0);
  const now = () => current;
  const store = (overrides.store as LeaderboardStore | undefined) ?? (await createSqliteStore(":memory:"));
  const service = await createLeaderboardService({
    now,
    ...overrides,
    store,
  });
  return {
    service,
    store,
    advance: (ms) => {
      current += ms;
    },
    now,
  };
}

async function expectLeaderboardError(promise: Promise<unknown>, status: number, code: string) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(LeaderboardError);
    expect((error as LeaderboardError).status).toBe(status);
    expect((error as LeaderboardError).code).toBe(code);
    return error as LeaderboardError;
  }
  throw new Error(`Expected LeaderboardError ${status} ${code}`);
}

describe("LeaderboardService", () => {
  it("creates an anonymous player, hashes cookie and sprint tokens in the DB, and records a best score", async () => {
    const { service, store, advance } = await makeService();

    const started = await service.startSprint({ cookieToken: null, name: "Yuki", ip: "198.51.100.1" });
    expect(started.token).toMatch(/^[A-Za-z0-9_-]{16,256}$/);
    expect(isPlausibleToken(started.cookieToken)).toBe(true);
    expect(started.token).not.toBe(started.cookieToken);
    expect(started.name).toMatch(/^Yuki #[A-HJ-NP-Z2-9]{4}$/);
    expect(started.expiresAt).toBeGreaterThan(Date.UTC(2026, 0, 1, 12, 0, 0));

    // Raw cookie token is never persisted: only its SHA-256 hash is.
    const playerByHash = await store.getPlayerByTokenHash(hashToken(started.cookieToken!));
    expect(playerByHash).not.toBeNull();
    expect(playerByHash!.token_hash).not.toBe(started.cookieToken);
    expect(playerByHash!.token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(await store.getPlayerByTokenHash(started.cookieToken!)).toBeNull();

    // Raw sprint token is hashed too.
    const sprintByRaw = await store.consumeSprint({
      tokenHash: started.token,
      playerId: playerByHash!.id,
      now: Date.now(),
    });
    expect(sprintByRaw).toBeNull();

    advance(35_000);
    await service.finishSprint({
      cookieToken: started.cookieToken!,
      token: started.token,
      cpm: 120,
      ip: "198.51.100.1",
    });

    const board = await service.getLeaderboard();
    expect(board).toEqual([{ name: started.name, cpm: 120 }]);

    await service.close();
  });

  it("reuses the persistent anonymous cookie and keeps a stable name tag", async () => {
    const { service, advance } = await makeService();
    const first = await service.startSprint({ cookieToken: null, name: "Scott", ip: "198.51.100.2" });
    advance(35_000);
    await service.finishSprint({ cookieToken: first.cookieToken!, token: first.token, cpm: 120, ip: "198.51.100.2" });

    const second = await service.startSprint({ cookieToken: first.cookieToken!, name: "Scott", ip: "198.51.100.2" });
    expect(second.cookieToken).toBeUndefined();
    expect(second.name).toBe(first.name);

    // A lower score must not overwrite the stored best.
    advance(45_000);
    await service.finishSprint({ cookieToken: first.cookieToken!, token: second.token, cpm: 90, ip: "198.51.100.2" });
    expect(await service.getLeaderboard()).toEqual([{ name: first.name, cpm: 120 }]);

    const third = await service.startSprint({ cookieToken: first.cookieToken!, name: "Scott", ip: "198.51.100.2" });
    advance(25_000);
    await service.finishSprint({ cookieToken: first.cookieToken!, token: third.token, cpm: 150, ip: "198.51.100.2" });
    expect(await service.getLeaderboard()).toEqual([{ name: first.name, cpm: 150 }]);

    await service.close();
  });

  it("gives duplicate names unique tags and formats every leaderboard name with its tag", async () => {
    const { service, advance } = await makeService();
    const yukiA = await service.startSprint({ cookieToken: null, name: "Yuki", ip: "198.51.100.3" });
    const yukiB = await service.startSprint({ cookieToken: null, name: "yuki", ip: "198.51.100.3" });
    const other = await service.startSprint({ cookieToken: null, name: "Mina", ip: "198.51.100.4" });

    const tagA = yukiA.name.split(" #")[1];
    const tagB = yukiB.name.split(" #")[1];
    expect(tagA).toMatch(TAG_PATTERN);
    expect(tagB).toMatch(TAG_PATTERN);
    expect(tagA).not.toBe(tagB);
    expect(yukiA.name).not.toBe(yukiB.name);
    expect(other.name).toMatch(/^Mina #[A-HJ-NP-Z2-9]{4}$/);

    advance(35_000);
    await service.finishSprint({ cookieToken: yukiA.cookieToken!, token: yukiA.token, cpm: 120, ip: "198.51.100.3" });
    await service.finishSprint({ cookieToken: yukiB.cookieToken!, token: yukiB.token, cpm: 150, ip: "198.51.100.3" });
    await service.finishSprint({ cookieToken: other.cookieToken!, token: other.token, cpm: 100, ip: "198.51.100.4" });

    const board = await service.getLeaderboard();
    expect(board.map((row) => row.cpm)).toEqual([150, 120, 100]);
    for (const row of board) expect(row.name).toMatch(/^.+ #[A-HJ-NP-Z2-9]{4}$/);
    expect(new Set(board.map((row) => row.name)).size).toBe(3);

    await service.close();
  });

  it("retries tag allocation on a duplicate-name collision", async () => {
    const tags = ["AAAA", "AAAA", "BBBB"];
    let index = 0;
    const tagGenerator = () => tags[Math.min(index++, tags.length - 1)];
    const { service, advance } = await makeService({ tagGenerator });

    const first = await service.startSprint({ cookieToken: null, name: "Yuki", ip: "198.51.100.5" });
    const second = await service.startSprint({ cookieToken: null, name: "Yuki", ip: "198.51.100.5" });
    expect(first.name).toBe("Yuki #AAAA");
    expect(second.name).toBe("Yuki #BBBB");

    advance(35_000);
    await service.finishSprint({ cookieToken: first.cookieToken!, token: first.token, cpm: 120, ip: "198.51.100.5" });
    await service.finishSprint({ cookieToken: second.cookieToken!, token: second.token, cpm: 120, ip: "198.51.100.5" });
    expect(await service.getLeaderboard()).toHaveLength(2);

    await service.close();
  });

  it("updates the tag when a player changes their name", async () => {
    let nextTag = 0;
    const tagGenerator = () => (nextTag++ === 0 ? "ABCD" : "WXYZ");
    const { service, advance } = await makeService({
      tagGenerator,
      tokenGenerator: (() => {
        let n = 0;
        return () => `test-secure-token-${String(++n).padStart(20, "0")}`;
      })(),
    });

    const first = await service.startSprint({ cookieToken: null, name: "Yuki", ip: "198.51.100.6" });
    expect(first.name).toBe("Yuki #ABCD");
    const second = await service.startSprint({ cookieToken: first.cookieToken!, name: "Mina", ip: "198.51.100.6" });
    expect(second.cookieToken).toBeUndefined();
    expect(second.name).toBe("Mina #WXYZ");

    advance(35_000);
    await service.finishSprint({ cookieToken: first.cookieToken!, token: second.token, cpm: 120, ip: "198.51.100.6" });
    // The same player remains one board row under their latest name.
    expect(await service.getLeaderboard()).toEqual([{ name: "Mina #WXYZ", cpm: 120 }]);

    await service.close();
  });

  it("enforces single-use sprint tokens and session ownership", async () => {
    const { service, advance } = await makeService();
    const a = await service.startSprint({ cookieToken: null, name: "Player A", ip: "198.51.100.7" });
    const b = await service.startSprint({ cookieToken: null, name: "Player B", ip: "198.51.100.8" });
    advance(35_000);

    // Missing cookie is an auth failure.
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: null, token: a.token, cpm: 120, ip: "198.51.100.7" }),
      401,
      "invalid_session",
    );
    // Another player's cookie cannot consume A's run token.
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: b.cookieToken!, token: a.token, cpm: 120, ip: "198.51.100.8" }),
      400,
      "invalid_sprint",
    );
    // A's token was not burned by B's rejected attempt.
    await service.finishSprint({ cookieToken: a.cookieToken!, token: a.token, cpm: 120, ip: "198.51.100.7" });
    // Replaying A's used token fails.
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: a.cookieToken!, token: a.token, cpm: 120, ip: "198.51.100.7" }),
      400,
      "invalid_sprint",
    );
    // Unknown cookie is rejected too.
    await expectLeaderboardError(
      service.finishSprint({
        cookieToken: "unknown-cookie-token-000000000000",
        token: a.token,
        cpm: 120,
        ip: "198.51.100.7",
      }),
      401,
      "invalid_session",
    );

    expect(await service.getLeaderboard()).toEqual([{ name: a.name, cpm: 120 }]);
    await service.close();
  });

  it("rejects expired sprint tokens", async () => {
    const { service, advance } = await makeService();
    const started = await service.startSprint({ cookieToken: null, name: "Slow", ip: "198.51.100.9" });
    advance(10 * 60 * 1_000 + 1);
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: started.cookieToken!, token: started.token, cpm: 60, ip: "198.51.100.9" }),
      400,
      "invalid_sprint",
    );
    expect(await service.getLeaderboard()).toEqual([]);
    await service.close();
  });

  it("validates server timing, burns rejected tokens, and accepts late-starting runs", async () => {
    const { service, advance } = await makeService();
    const tooFast = await service.startSprint({ cookieToken: null, name: "Cheater", ip: "198.51.100.10" });
    advance(2_000);
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: tooFast.cookieToken!, token: tooFast.token, cpm: 600, ip: "198.51.100.10" }),
      422,
      "implausible_score",
    );
    // Token was consumed even though validation failed.
    advance(10_000);
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: tooFast.cookieToken!, token: tooFast.token, cpm: 240, ip: "198.51.100.10" }),
      400,
      "invalid_sprint",
    );

    const overCeiling = await service.startSprint({ cookieToken: tooFast.cookieToken!, name: "Cheater", ip: "198.51.100.10" });
    advance(60_000);
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: tooFast.cookieToken!, token: overCeiling.token, cpm: 601, ip: "198.51.100.10" }),
      422,
      "implausible_score",
    );

    const badShape = await service.startSprint({ cookieToken: tooFast.cookieToken!, name: "Cheater", ip: "198.51.100.10" });
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: tooFast.cookieToken!, token: badShape.token, cpm: 0, ip: "198.51.100.10" }),
      400,
      "invalid_request",
    );
    // Shape errors happen before consumption, so the token can still be used.
    advance(35_000);
    await service.finishSprint({ cookieToken: tooFast.cookieToken!, token: badShape.token, cpm: 120, ip: "198.51.100.10" });
    expect(await service.getLeaderboard()).toEqual([{ name: tooFast.name, cpm: 120 }]);

    // Player waited 15s after clicking Start, then typed at 180 CPM (20s active).
    const late = await service.startSprint({ cookieToken: null, name: "Patient", ip: "198.51.100.11" });
    advance(35_000);
    await service.finishSprint({ cookieToken: late.cookieToken!, token: late.token, cpm: 180, ip: "198.51.100.11" });
    expect((await service.getLeaderboard())[0]).toEqual({ name: late.name, cpm: 180 });

    await service.close();
  });

  it("rate limits sprint starts per player and per IP", async () => {
    const { service, advance } = await makeService({ limits: { startPerMinute: 2, ipStartsPerMinute: 10 } });
    const first = await service.startSprint({ cookieToken: null, name: "Limited", ip: "198.51.100.12" });
    await service.startSprint({ cookieToken: first.cookieToken!, name: "Limited", ip: "198.51.100.12" });
    await expectLeaderboardError(
      service.startSprint({ cookieToken: first.cookieToken!, name: "Limited", ip: "198.51.100.12" }),
      429,
      "rate_limited",
    );
    advance(61_000);
    await service.startSprint({ cookieToken: first.cookieToken!, name: "Limited", ip: "198.51.100.12" });

    const ipLimited = await makeService({ limits: { ipStartsPerMinute: 2, startPerMinute: 100 } });
    await ipLimited.service.startSprint({ cookieToken: null, name: "A", ip: "198.51.100.13" });
    await ipLimited.service.startSprint({ cookieToken: null, name: "B", ip: "198.51.100.13" });
    await expectLeaderboardError(
      ipLimited.service.startSprint({ cookieToken: null, name: "C", ip: "198.51.100.13" }),
      429,
      "rate_limited",
    );
    ipLimited.advance(61_000);
    await ipLimited.service.startSprint({ cookieToken: null, name: "C", ip: "198.51.100.13" });

    await service.close();
    await ipLimited.service.close();
  });

  it("opportunistically prunes sprint rows older than the hourly rate-limit window", async () => {
    const { service, store, advance } = await makeService();
    const first = await service.startSprint({ cookieToken: null, name: "Prune", ip: "198.51.100.16" });
    const player = await store.getPlayerByTokenHash(hashToken(first.cookieToken!));
    expect(player).not.toBeNull();

    // A second sprint 30 minutes later is still inside the hourly window.
    advance(30 * 60 * 1_000);
    await service.startSprint({ cookieToken: first.cookieToken!, name: "Prune", ip: "198.51.100.16" });
    expect(await store.countSprintsSince(player!.id, 0)).toBe(2);

    // Just over an hour after the first sprint, cleanup removes only the row
    // whose issued_at is now older than the hourly rate-limit cutoff.
    advance(30 * 60 * 1_000 + 1);
    await service.startSprint({ cookieToken: first.cookieToken!, name: "Prune", ip: "198.51.100.16" });
    expect(await store.countSprintsSince(player!.id, 0)).toBe(2);

    await service.close();
  });

  it("rate limits finish floods per IP", async () => {
    const { service } = await makeService({ limits: { ipFinishesPerMinute: 1 } });
    await service.startSprint({ cookieToken: null, name: "Flood", ip: "198.51.100.14" });
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: null, token: "x".repeat(43), cpm: 120, ip: "198.51.100.14" }),
      401,
      "invalid_session",
    );
    await expectLeaderboardError(
      service.finishSprint({ cookieToken: null, token: "x".repeat(43), cpm: 120, ip: "198.51.100.14" }),
      429,
      "rate_limited",
    );
    await service.close();
  });

  it("validates leaderboard limits and keeps only the atomic best score", async () => {
    const { service, store } = await makeService();
    await expectLeaderboardError(service.getLeaderboard(0), 400, "invalid_request");
    await expectLeaderboardError(service.getLeaderboard(101), 400, "invalid_request");
    await expectLeaderboardError(service.getLeaderboard(1.5), 400, "invalid_request");

    const started = await service.startSprint({ cookieToken: null, name: "Atomic", ip: "198.51.100.15" });
    const player = await store.getPlayerByTokenHash(hashToken(started.cookieToken!));
    expect(player).not.toBeNull();
    await Promise.all([
      store.recordBest({ playerId: player!.id, cpm: 100, now: 1 }),
      store.recordBest({ playerId: player!.id, cpm: 150, now: 2 }),
      store.recordBest({ playerId: player!.id, cpm: 120, now: 3 }),
    ]);
    expect(await service.getLeaderboard(1)).toEqual([{ name: started.name, cpm: 150 }]);

    await service.close();
  });
});

it("keeps a separate best per country and leaves unknown locations global only", async () => {
  const { service, advance, store } = await makeService();
  let cookieToken: string | null = null;
  for (const [country, cpm] of [["JP", 120], ["US", 100], ["JP", 90], [undefined, 150]] as const) {
    const run = await service.startSprint({ name: "Sora", cookieToken });
    cookieToken = run.cookieToken ?? cookieToken;
    advance(3600000 / cpm);
    await service.finishSprint({ cookieToken, token: run.token, country, cpm });
  }
  expect(await service.countries()).toEqual(["JP", "US"]);
  expect((await service.getLeaderboard())[0].cpm).toBe(150);
  expect((await service.getLeaderboard(10, "JP"))[0].cpm).toBe(120);
  expect((await service.getLeaderboard(10, "US"))[0].cpm).toBe(100);
  expect(await service.getLeaderboard(10, "CA")).toEqual([]);
  await store.close();
});

it("returns best-score positions beyond the top ten and breaks ties by earliest finish", async () => {
  const { service, advance, store } = await makeService();
  try {
    for (let i = 0; i < 11; i++) {
      const run = await service.startSprint({ name: "Sora", cookieToken: null });
      advance(30000);
      await service.finishSprint({ cookieToken: run.cookieToken!, token: run.token, country: i ? "US" : "JP", cpm: 120 });
    }
    let cookieToken: string | null = null;
    for (const cpm of [120, 100]) {
      const run = await service.startSprint({ name: "Sora", cookieToken });
      cookieToken = run.cookieToken ?? cookieToken;
      advance(3600000 / cpm);
      expect(await service.finishSprint({ cookieToken, token: run.token, country: "JP", cpm })).toEqual({
        global: { rank: 12, cpm: 120 },
        country: { code: "JP", rank: 2, cpm: 120 },
      });
    }
  } finally {
    await store.close();
  }
});
