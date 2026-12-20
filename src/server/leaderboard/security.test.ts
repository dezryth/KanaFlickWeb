import { describe, expect, it } from "vitest";
import {
  formatLeaderboardName,
  generateSecureToken,
  generateTag,
  hashToken,
  isPlausibleToken,
  nameKeyFor,
  sanitizeDisplayName,
  validateSprintScore,
} from "./security";
import { compileSqliteQuery } from "./store";

describe("leaderboard security helpers", () => {
  it("generates random high-entropy tokens and hashes them one-way", () => {
    const a = generateSecureToken();
    const b = generateSecureToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(isPlausibleToken(a)).toBe(true);

    const hash = hashToken(a);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(a);
    expect(hashToken(a)).toBe(hash);
    expect(hashToken(b)).not.toBe(hash);
  });

  it("rejects malformed token shapes", () => {
    expect(isPlausibleToken("")).toBe(false);
    expect(isPlausibleToken("short")).toBe(false);
    expect(isPlausibleToken("x".repeat(257))).toBe(false);
    expect(isPlausibleToken("has spaces and is long enough")).toBe(false);
    expect(isPlausibleToken(null)).toBe(false);
  });

  it("sanitises names consistently with share cards", () => {
    expect(sanitizeDisplayName(42)).toBeNull();
    expect(sanitizeDisplayName("  Yuki\u0000  Tanaka  ")).toBe("Yuki Tanaka");
    expect(sanitizeDisplayName("")).toBe("Kana Flicker");
    expect(Array.from(sanitizeDisplayName("あ".repeat(30)) ?? "")).toHaveLength(18);
    expect(nameKeyFor("YUKI")).toBe(nameKeyFor("yuki"));
  });

  it("creates readable unique tags and formatted names", () => {
    const tag = generateTag();
    expect(tag).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
    const deterministic = generateTag(() => new Uint8Array([0, 1, 2, 3]));
    expect(deterministic).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
    expect(formatLeaderboardName("Yuki", "A2B3")).toBe("Yuki #A2B3");
  });

  it("validates claimed CPM against server-measured time", () => {
    // 60 kana at 120 CPM takes 30 seconds; 35s server window is fine.
    expect(validateSprintScore({ cpm: 120, elapsedMs: 35_000 })).not.toBeNull();
    // Waiting before the first keystroke is allowed: 180 CPM in a 30s window
    // only needs 20s of active typing.
    expect(validateSprintScore({ cpm: 180, elapsedMs: 30_000 })).not.toBeNull();
    // Claiming 180 CPM with only 10s of server time needs 20s of typing.
    expect(validateSprintScore({ cpm: 180, elapsedMs: 10_000 })).toBeNull();
    // A 600 CPM run needs at least 6 seconds; 2 seconds is impossible.
    expect(validateSprintScore({ cpm: 600, elapsedMs: 2_000 })).toBeNull();
    // 5% grace covers rounding at the boundary.
    expect(validateSprintScore({ cpm: 120, elapsedMs: 28_000 })).toBeNull();
    expect(validateSprintScore({ cpm: 120, elapsedMs: 28_800 })).not.toBeNull();
    expect(validateSprintScore({ cpm: 120, elapsedMs: 30_000 })).not.toBeNull();

    // Realistic 69-kana runs (last word crosses 60): 69 kana at 150 CPM is
    // 27.6s active, so a 37.6s server window with 10s first-key delay is fine.
    expect(validateSprintScore({ cpm: 150, elapsedMs: 37_600 })).not.toBeNull();
    // A legitimate fast run at 600 CPM: 69 kana is 6.9s active, plus ~5s delay.
    expect(validateSprintScore({ cpm: 600, elapsedMs: 12_000 })).not.toBeNull();

    // Waiting arbitrarily long then claiming a high CPM is rejected: 600 CPM
    // allows at most ~6.9s active plus the 15s network/first-key window.
    expect(validateSprintScore({ cpm: 600, elapsedMs: 60_000 })).toBeNull();
    expect(validateSprintScore({ cpm: 600, elapsedMs: 600_000 })).toBeNull();
    expect(validateSprintScore({ cpm: 600, elapsedMs: 22_500 })).toBeNull();
    // Even a modest score cannot be back-filled minutes after starting.
    expect(validateSprintScore({ cpm: 120, elapsedMs: 300_000 })).toBeNull();
    expect(validateSprintScore({ cpm: 120, elapsedMs: 60_000 })).toBeNull();

    expect(validateSprintScore({ cpm: 601, elapsedMs: 60_000 })).toBeNull();
    expect(validateSprintScore({ cpm: 0, elapsedMs: 60_000 })).toBeNull();
    expect(validateSprintScore({ cpm: Number.NaN, elapsedMs: 60_000 })).toBeNull();
    expect(validateSprintScore({ cpm: Number.POSITIVE_INFINITY, elapsedMs: 60_000 })).toBeNull();
    expect(validateSprintScore({ cpm: 120, elapsedMs: 500 })).toBeNull();
  });

  it("compiles numbered placeholders to SQLite positional parameters", () => {
    const compiled = compileSqliteQuery(
      "UPDATE t SET used = $1 WHERE hash = $2 AND expires > $1 RETURNING id",
      [100, "abc"],
    );
    expect(compiled.text).toBe("UPDATE t SET used = ? WHERE hash = ? AND expires > ? RETURNING id");
    expect(compiled.params).toEqual([100, "abc", 100]);
  });
});
