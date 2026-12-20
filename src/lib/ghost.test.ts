import { expect, it } from "vitest";
import { positionAt, raceDeck, type Ghost } from "./ghost";
import { decodeShareCode, encodeShareCode, raceRival } from "./share";

const ghost: Ghost = {
  ids: [5, 3, 2, 4, 1, 0], total: 60, finish: 30016,
  splits: [{ ms: 0, position: 1 }, { ms: 320, position: 2 }, { ms: 430, position: 1 },
    { ms: 2010, position: 4 }, { ms: 30016, position: 60 }],
};
const score = { name: "Sora", cpm: 119.9, seconds: 30.016, words: 6, kana: 60, ghost };

it("preserves millisecond splits, corrections and simultaneous commits across ranked and replay links", () => {
  for (const ranks of [undefined, { global: 42 }]) {
    const code = encodeShareCode({ ...score, ranks });
    expect(raceRival(code)?.ghost).toEqual(ghost);
    expect(decodeShareCode(code)?.ranks).toEqual(ranks);
    expect(decodeShareCode(code.slice(0, -3))).toBeNull();
  }
  expect([0, 319, 320, 430, 2009, 2010, 31000].map(ms => positionAt(ghost.splits, ms))).toEqual([1,1,2,1,1,4,60]);
});

it("requires valid word IDs and the same finish line", () => {
  const words = ghost.ids.map(id => ({ word: String(id), spelling: "あ".repeat(10), definition: "", isKatakana: false }));
  expect(raceDeck(words, ghost)).toEqual(ghost.ids.map(id => words[id]));
  expect(raceDeck(words.slice(1), ghost)).toBeNull();
  expect(raceDeck(words, { ...ghost, total: 61 })).toBeNull();
  expect(decodeShareCode(encodeShareCode({ ...score, kana: 61 }))).toBeNull();
});
