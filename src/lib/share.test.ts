import { describe, expect, it } from "vitest";
import {
  buildShareText,
  challengeHref,
  decodeShareCode,
  encodeShareCode,
  parseRival,
  SAMPLE_RESULT,
  sanitizeNickname,
  sharePath,
} from "./share";

describe("share codes", () => {
  it("round-trips the sample result in a short URL-safe code", () => {
    const code = encodeShareCode(SAMPLE_RESULT);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(code.length).toBeLessThan(45);
    expect(decodeShareCode(code)).toEqual({
      version: 1,
      name: "Kana Flicker",
      cpm: 128.4,
      seconds: 28,
      words: 16,
      kana: 62,
      date: "2026-12-20",
      grade: "A+",
    });
    expect(sharePath(code)).toBe(`/r/${code}`);
  });

  it("round-trips Japanese, emoji and max-length nicknames", () => {
    const name = "さくら🌸 かな";
    const decoded = decodeShareCode(
      encodeShareCode({ name, cpm: 130, seconds: 27.7, words: 15, kana: 64, date: "2026-12-20" }),
    );
    expect(decoded?.name).toBe(name);
    expect(decoded?.cpm).toBe(130);
    expect(decoded?.seconds).toBe(27.7);
  });

  it("caps very long or multi-byte names to 18 characters and 72 bytes", () => {
    const long = "あ".repeat(40);
    const decoded = decodeShareCode(encodeShareCode({ ...SAMPLE_RESULT, name: long }));
    expect(Array.from(decoded?.name ?? "")).toHaveLength(18);
    expect(new TextEncoder().encode(decoded?.name).length).toBeLessThanOrEqual(72);
  });

  it("defaults a blank name and strips control characters", () => {
    expect(sanitizeNickname("   ")).toBe("Kana Flicker");
    expect(sanitizeNickname(undefined)).toBe("Kana Flicker");
    expect(sanitizeNickname("  Scott \n  R.  ")).toBe("Scott R.");
    expect(sanitizeNickname("a".repeat(30))).toHaveLength(18);
  });

  it("rejects malformed, tampered or truncated codes", () => {
    const code = encodeShareCode(SAMPLE_RESULT);
    expect(decodeShareCode("")).toBeNull();
    expect(decodeShareCode("not a code!")).toBeNull();
    expect(decodeShareCode(code.slice(0, -2))).toBeNull();
    expect(decodeShareCode(code + "A")).toBeNull();

    // Flip one payload character (without fixing the checksum).
    const index = 2;
    const replacement = code[index] === "A" ? "B" : "A";
    const tampered = code.slice(0, index) + replacement + code.slice(index + 1);
    expect(decodeShareCode(tampered)).toBeNull();

    const random = btoa("\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    expect(decodeShareCode(random)).toBeNull();
  });

  it("keeps the unrounded grade when the displayed CPM rounds up a threshold", () => {
    // 129.96 displays as 130.0 CPM but is still an A+ on the ladder.
    const decoded = decodeShareCode(
      encodeShareCode({ ...SAMPLE_RESULT, cpm: 129.96, seconds: 30.04, kana: 64.2 }),
    );
    expect(decoded?.cpm).toBe(130);
    expect(decoded?.grade).toBe("A+");
    expect(decoded?.seconds).toBe(30);
    expect(decoded?.kana).toBe(64);

    const trueS = decodeShareCode(encodeShareCode({ ...SAMPLE_RESULT, cpm: 130 }));
    expect(trueS?.grade).toBe("S");
  });

  it("builds challenge links and parses them back", () => {
    const href = challengeHref({ name: "Scott R.", cpm: 128.4 });
    expect(href).toBe("/play?mode=ranked&vs=128.4&name=Scott%20R.");
    expect(parseRival("128.4", "Scott R.")).toEqual({ name: "Scott R.", cpm: 128.4 });
    expect(parseRival("abc", "Scott")).toBeNull();
    expect(parseRival("-5", "Scott")).toBeNull();
    expect(parseRival("0", "Scott")).toBeNull();
    expect(parseRival("9000", "Scott")).toBeNull();
    expect(parseRival(undefined, "Scott")).toBeNull();
    expect(parseRival("100", undefined)).toEqual({ name: "Rival", cpm: 100 });
    expect(parseRival("100", "   ")).toEqual({ name: "Rival", cpm: 100 });
  });

  it("writes social copy with the grade derived from the raw speed", () => {
    expect(buildShareText({ cpm: 128.4, seconds: 28, grade: "A+" })).toContain("A+ rank");
    expect(buildShareText({ cpm: 128.4, seconds: 28, grade: "A+" })).toContain("128.4 CPM");
    expect(buildShareText({ cpm: 132, seconds: 27.2, grade: "S" })).toContain("S rank");
  });
});

it("preserves dated standings with and without a country", () => {
  for (const ranks of [{ global: 100000 }, { global: 42, country: { code: "JP", rank: 7 } }]) {
    const code = encodeShareCode({ ...SAMPLE_RESULT, ranks, date: "2026-12-20" });
    expect(decodeShareCode(code)).toMatchObject({ version: 2, ranks, date: "2026-12-20" });
  }
});
