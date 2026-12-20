import { matchScript } from "./kana";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildDeck, normalizeWords, shuffle, WORD_COUNT } from "./words";

const raw = JSON.parse(readFileSync(path.join(process.cwd(), "public/data/words.json"), "utf8"));

describe("word dictionary", () => {
  it("contains the 8,337 entries reused from the KanaFlick app", () => {
    const words = normalizeWords(raw);
    expect(raw).toHaveLength(WORD_COUNT);
    expect(words).toHaveLength(WORD_COUNT);
    expect(words[0]).toMatchObject({ spelling: "ラジオカセット", isKatakana: true, definition: "radio cassette player" });
    expect(words.find((w) => w.word === "愛")).toMatchObject({ spelling: "あい", definition: "love" });
  });

  it("accepts hiragana for every katakana and mixed dictionary prompt", () => {
    for (const { spelling } of normalizeWords(raw)) {
      if (!/[ァ-ヶ]/.test(spelling)) continue;
      const reading = spelling.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
      expect(matchScript(reading, spelling)).toBe(spelling);
      expect(matchScript(reading.normalize("NFD"), spelling)).toBe(spelling);
    }
  });

  it("keeps every prompt typeable on a Japanese flick keyboard", () => {
    const words = normalizeWords(raw);
    const spaced = words.filter((w) => w.spelling.includes(" "));
    // じゅう とお was already spaced; より、ほう loses its untypable comma.
    expect(spaced.map((w) => w.spelling).sort()).toEqual(["じゅう とお", "より ほう"]);
    for (const word of words) {
      expect(word.spelling).toMatch(/^[\u3040-\u309f\u30a0-\u30ffー ]+$/);
      expect(word.spelling).not.toContain("、");
    }
  });

  it("drops malformed rows instead of crashing", () => {
    const words = normalizeWords([{ Spelling: "あ" }, { Spelling: "" }, null, { Word: "x" }, { Spelling: "い", Definition: "stomach" }]);
    expect(words).toHaveLength(2);
    expect(words[0]).toMatchObject({ word: null, spelling: "あ", definition: "", isKatakana: false });
    expect(words[1]).toMatchObject({ word: null, spelling: "い", definition: "stomach" });
    expect(() => normalizeWords({})).toThrow();
  });

  it("excludes katakana words only in practice when requested", () => {
    const words = normalizeWords(raw);
    const ranked = buildDeck(words, "ranked", { skipKatakana: true, rng: () => 0.5 });
    expect(ranked).toHaveLength(WORD_COUNT);
    const practice = buildDeck(words, "practice", { skipKatakana: true, rng: () => 0.5 });
    expect(practice.length).toBe(WORD_COUNT - words.filter((w) => w.isKatakana).length);
    expect(practice.every((w) => !w.isKatakana)).toBe(true);
    const allPractice = buildDeck(words, "practice", { skipKatakana: false, rng: () => 0.5 });
    expect(allPractice).toHaveLength(WORD_COUNT);
  });

  it("shuffles a copy without losing or duplicating entries", () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    let seed = 7;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const output = shuffle(input, rng);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(output).not.toEqual(input);
    expect(output.slice().sort((a, b) => a - b)).toEqual(input);
  });
});
