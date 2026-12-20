import { describe, expect, it } from "vitest";
import {
  applyKeypadKey,
  describeKey,
  FLICK_KEYS,
  kanaForKey,
  keyForFlick,
  type FlickKeyDef,
  type KeypadKey,
} from "./keypad";

const key = (id: string): FlickKeyDef => {
  const found = FLICK_KEYS.find((k) => k.id === id);
  if (!found) throw new Error(`missing key ${id}`);
  return found;
};

describe("optional flick key layout", () => {
  it("uses the classic 3×4 grid order", () => {
    expect(FLICK_KEYS.map((k) => k.id)).toEqual([
      "a", "ka", "sa",
      "ta", "na", "ha",
      "ma", "ya", "ra",
      "small", "wa", "dakuten",
    ]);
  });

  it("maps flick directions to kana families", () => {
    expect(kanaForKey(key("a"), "tap")).toBe("あ");
    expect(kanaForKey(key("a"), "left")).toBe("い");
    expect(kanaForKey(key("a"), "up")).toBe("う");
    expect(kanaForKey(key("a"), "right")).toBe("え");
    expect(kanaForKey(key("a"), "down")).toBe("お");
    expect(kanaForKey(key("wa"), "tap")).toBe("わ");
    expect(kanaForKey(key("wa"), "left")).toBe("を");
    expect(kanaForKey(key("wa"), "up")).toBe("ん");
    expect(kanaForKey(key("wa"), "right")).toBe("ー");
    expect(kanaForKey(key("ya"), "up")).toBe("ゆ");
    expect(kanaForKey(key("ya"), "right")).toBe("よ");
  });

  it("falls back to the centre kana for unassigned directions", () => {
    expect(kanaForKey(key("ya"), "left")).toBe("や");
    expect(kanaForKey(key("ya"), "down")).toBe("や");
    expect(kanaForKey(key("wa"), "down")).toBe("わ");
  });

  it("turns 小 and ゛ into modifier keys regardless of direction", () => {
    expect(keyForFlick(key("small"), "left")).toEqual({ type: "small" });
    expect(keyForFlick(key("dakuten"), "down")).toEqual({ type: "dakuten" });
    expect(keyForFlick(key("ka"), "up")).toEqual({ type: "kana", char: "く" });
  });

  it("describes gestures for assistive technology", () => {
    expect(describeKey(key("ka"))).toContain("flick up for く");
    expect(describeKey(key("small"))).toContain("small");
  });
});

describe("applyKeypadKey", () => {
  const kana = (char: string): KeypadKey => ({ type: "kana", char });

  it("appends kana and backspaces", () => {
    let raw = "";
    raw = applyKeypadKey(raw, kana("ひ"));
    raw = applyKeypadKey(raw, kana("か"));
    raw = applyKeypadKey(raw, kana("り"));
    expect(raw).toBe("ひかり");
    expect(applyKeypadKey(raw, { type: "backspace" })).toBe("ひか");
    expect(applyKeypadKey("", { type: "backspace" })).toBe("");
  });

  it("appends a space when needed", () => {
    expect(applyKeypadKey("じゅう", { type: "space" })).toBe("じゅう ");
  });

  it("toggles dakuten and small kana on the final character", () => {
    expect(applyKeypadKey("か", { type: "dakuten" })).toBe("が");
    expect(applyKeypadKey("が", { type: "dakuten" })).toBe("か");
    expect(applyKeypadKey("は", { type: "dakuten" })).toBe("ば");
    expect(applyKeypadKey("ば", { type: "dakuten" })).toBe("ぱ");
    expect(applyKeypadKey("ぱ", { type: "dakuten" })).toBe("は");
    expect(applyKeypadKey("き", { type: "dakuten" })).toBe("ぎ");
    expect(applyKeypadKey("つ", { type: "small" })).toBe("っ");
    expect(applyKeypadKey("きょ", { type: "small" })).toBe("きよ");
    expect(applyKeypadKey("きよ", { type: "small" })).toBe("きょ");
    expect(applyKeypadKey("", { type: "small" })).toBe("");
    expect(applyKeypadKey("", { type: "dakuten" })).toBe("");
  });

  it("builds きょう from flicks", () => {
    let raw = "";
    raw = applyKeypadKey(raw, keyForFlick(key("ka"), "left")); // き
    raw = applyKeypadKey(raw, keyForFlick(key("ya"), "right")); // よ
    raw = applyKeypadKey(raw, keyForFlick(key("small"), "tap")); // ょ
    raw = applyKeypadKey(raw, keyForFlick(key("a"), "up")); // う
    expect(raw).toBe("きょう");
  });

  it("refuses to append beyond maxLength but still edits", () => {
    expect(applyKeypadKey("ひか", kana("り"), { maxLength: 2 })).toBe("ひか");
    expect(applyKeypadKey("ひか", { type: "backspace" }, { maxLength: 2 })).toBe("ひ");
    expect(applyKeypadKey("は", { type: "dakuten" }, { maxLength: 1 })).toBe("ば");
  });
});
