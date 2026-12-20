import { describe, expect, it } from "vitest";
import {
  characterRequiresRendaku,
  convertHiraganaToKatakana,
  correctPrefix,
  matchScript,
  toggleDakuten,
  toggleSmall,
} from "./kana";

describe("KanaHelper port", () => {
  // Mirrors KanaFlick.Testing/KanaHelperTests.cs.
  it.each([
    ["こひ\u309aーする", "コピーする", "コピーする", "コピーする"],
    ["らし゛お", "ラジオ", "ラジオ", "ラジオ"],
    ["ｺﾋﾟｰする", "コピーする", "コピーする", "コピーする"],
    ["えね", "エネルギー", "エネ", "エネ"],
    ["エネるぎー", "エネルギー", "エネルギー", "エネルギー"],
    ["こぴーする", "コピーする", "コピーする", "コピーする"],
    ["じぇっとき", "ジェットき", "ジェットき", "ジェットき"],
    ["ゔぁいおりん", "ヴァイオリン", "ヴァイオリン", "ヴァイオリン"],
    ["おばあ", "おばあさん", "おばあ", "おばあ"],
    ["たこ", "タクシー", "タコ", "タ"],
    ["", "タクシー", "", ""],
  ])("matches script and prefix for %s → %s", (typed, target, display, prefix) => {
    const converted = matchScript(typed, target);
    expect(converted).toBe(display);
    expect(correctPrefix(converted, target)).toBe(prefix);
  });

  it("converts hiragana to katakana and leaves other characters alone", () => {
    expect(convertHiraganaToKatakana("あ")).toBe("ア");
    expect(convertHiraganaToKatakana("ん")).toBe("ン");
    expect(convertHiraganaToKatakana("ー")).toBe("ー");
    expect(convertHiraganaToKatakana("A")).toBe("A");
    expect(convertHiraganaToKatakana("漢")).toBe("漢");
  });

  it("keeps extra typed characters after the target length", () => {
    expect(matchScript("たこX", "タコ")).toBe("タコX");
    expect(correctPrefix("タコX", "タコ")).toBe("タコ");
  });

  it.each([
    ["き", "ギ"],
    ["ひ", "ピ"],
    ["つ", "ッ"],
    ["よ", "ョ"],
    ["う", "ヴ"],
  ])("keeps the final kana editable when %s could become %s", (typed, expected) => {
    expect(characterRequiresRendaku(typed, expected)).toBe(true);
  });

  it("does not flag unrelated characters as pending modifiers", () => {
    expect(characterRequiresRendaku("あ", "ア")).toBe(false);
    expect(characterRequiresRendaku("か", "こ")).toBe(false);
  });
});

describe("optional flick pad modifiers", () => {
  it("cycles dakuten and handakuten on the final kana", () => {
    expect(toggleDakuten("か")).toBe("が");
    expect(toggleDakuten("が")).toBe("か");
    expect(toggleDakuten("は")).toBe("ば");
    expect(toggleDakuten("ば")).toBe("ぱ");
    expect(toggleDakuten("ぱ")).toBe("は");
    expect(toggleDakuten("つ")).toBe("づ");
    expect(toggleDakuten("う")).toBe("ゔ");
    expect(toggleDakuten("あ")).toBe("あ");
  });

  it("toggles small kana and back", () => {
    expect(toggleSmall("つ")).toBe("っ");
    expect(toggleSmall("っ")).toBe("つ");
    expect(toggleSmall("や")).toBe("ゃ");
    expect(toggleSmall("ょ")).toBe("よ");
    expect(toggleSmall("ん")).toBe("ん");
  });
});
