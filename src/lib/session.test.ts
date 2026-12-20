import { describe, expect, it } from "vitest";
import type { KeypadKey } from "./keypad";
import { KanaSession } from "./session";
import type { WordEntry } from "./words";

const word = (spelling: string, wordText: string | null = null): WordEntry => ({
  word: wordText,
  spelling,
  definition: "test word",
  isKatakana: spelling === "テスト",
});

/** Deterministic clock for session tests. */
function fakeClock(start = 1000) {
  let value = start;
  return {
    now: () => value,
    advance(ms: number) {
      value += ms;
    },
    set(ms: number) {
      value = ms;
    },
  };
}

const input = (session: KanaSession, text: string) => session.setInput(text);

describe("KanaSession", () => {
  it("does not start the clock until the first character", () => {
    const clock = fakeClock();
    const session = new KanaSession({ words: [word("ひかり", "光")], mode: "ranked", now: clock.now });

    clock.advance(5000);
    expect(session.getSnapshot().elapsedMs).toBe(0);
    expect(session.getSnapshot().timerRunning).toBe(false);

    input(session, "ひ");
    expect(session.getSnapshot().timerRunning).toBe(true);
    clock.advance(1000);
    session.tick();
    expect(session.getSnapshot().elapsedMs).toBe(1000);
    expect(session.getSnapshot().cpm).toBeCloseTo(60);
  });

  it("completes a word and resets the input buffer", () => {
    const clock = fakeClock();
    const session = new KanaSession({ words: [word("ひかり"), word("そら")], mode: "practice", now: clock.now });

    input(session, "ひか");
    expect(session.getSnapshot().prefixLength).toBe(2);
    expect(session.getSnapshot().correctChars).toBe(2);
    expect(session.getSnapshot().convertedInput).toBe("ひか");

    input(session, "ひかり");
    const s = session.getSnapshot();
    expect(s.wordsCompleted).toBe(1);
    expect(s.completedChars).toBe(3);
    expect(s.rawInput).toBe("");
    expect(s.currentWord?.spelling).toBe("そら");
    expect(s.nextWord).toBeNull();
  });

  it("matches katakana targets from hiragana input and handles mixed spellings", () => {
    const clock = fakeClock();
    const session = new KanaSession({
      words: [word("コピーする"), word("エネルギー")],
      mode: "practice",
      now: clock.now,
    });

    input(session, "こぴー");
    expect(session.getSnapshot().convertedInput).toBe("コピー");
    expect(session.getSnapshot().prefixLength).toBe(3);
    input(session, "こぴーする");
    expect(session.getSnapshot().wordsCompleted).toBe(1);

    input(session, "えね");
    expect(session.getSnapshot().convertedInput).toBe("エネ");
    input(session, "えねるぎー");
    expect(session.getSnapshot().wordsCompleted).toBe(2);
  });

  it("only counts the correct prefix and lets typos cost time", () => {
    const clock = fakeClock();
    const session = new KanaSession({ words: [word("ひかり")], mode: "practice", now: clock.now });

    input(session, "ひ");
    clock.advance(500);
    input(session, "ひか");
    expect(session.getSnapshot().prefixLength).toBe(2);

    clock.advance(500);
    input(session, "ひかX");
    expect(session.getSnapshot().prefixLength).toBe(2);
    expect(session.getSnapshot().correctChars).toBe(2);
    expect(session.getSnapshot().cpm).toBeCloseTo(120);

    clock.advance(500);
    input(session, "ひかり");
    const result = session.getResult();
    expect(result).not.toBeNull();
    expect(result?.correctChars).toBe(3);
    expect(result?.elapsedMs).toBe(1500);
    // 3 kana in 1.5 s = 120 CPM, which is exactly the A+ threshold.
    expect(result?.cpm).toBeCloseTo(120);
    expect(result?.grade).toBe("A+");
    expect(result?.finishReason).toBe("exhausted");
  });

  it("excludes paused time and restarts the clock on the next character after resume", () => {
    const clock = fakeClock(0);
    const session = new KanaSession({ words: [word("ひかり")], mode: "practice", now: clock.now });

    input(session, "ひ");
    clock.advance(1000);
    session.pause();
    expect(session.getSnapshot().phase).toBe("paused");
    clock.advance(10_000);
    session.tick();
    expect(session.getSnapshot().elapsedMs).toBe(1000);
    expect(session.getSnapshot().cpm).toBeCloseTo(60);

    // Input while paused is ignored.
    input(session, "ひか");
    expect(session.getSnapshot().rawInput).toBe("ひ");

    session.resume();
    clock.advance(2000);
    session.tick();
    expect(session.getSnapshot().elapsedMs).toBe(1000);
    expect(session.getSnapshot().timerRunning).toBe(false);

    input(session, "ひか");
    clock.advance(1000);
    input(session, "ひかり");
    const result = session.getResult();
    expect(result?.elapsedMs).toBe(2000);
    expect(result?.cpm).toBeCloseTo(90);
  });

  it("ignores empty input so Backspace in an empty field does not start the clock", () => {
    const clock = fakeClock();
    const session = new KanaSession({ words: [word("ひかり")], mode: "ranked", now: clock.now });
    input(session, "");
    clock.advance(1000);
    expect(session.getSnapshot().elapsedMs).toBe(0);
    expect(session.getSnapshot().timerRunning).toBe(false);
  });

  it("finishes ranked on the word that lands on 60 kana and leaves later words untouched", () => {
    const clock = fakeClock(0);
    // 15 × 4-kana words = 60 kana exactly; two extra words prove it stops at 60.
    const words = Array.from({ length: 17 }, (_, i) => word(`あいう${i % 2 === 0 ? "え" : "お"}`));
    const session = new KanaSession({ words, mode: "ranked", now: clock.now });

    for (let i = 0; i < 14; i++) {
      if (i > 0) clock.advance(1000);
      input(session, words[i].spelling);
      expect(session.getSnapshot().phase).toBe("playing");
      expect(session.getSnapshot().wordsCompleted).toBe(i + 1);
    }
    expect(session.getSnapshot().completedChars).toBe(56);
    expect(session.getSnapshot().rankedComplete).toBe(false);

    clock.advance(1000);
    input(session, words[14].spelling);
    const result = session.getResult();
    expect(result).not.toBeNull();
    expect(result?.finishReason).toBe("ranked-complete");
    expect(result?.rankedComplete).toBe(true);
    expect(result?.completedChars).toBe(60);
    expect(result?.wordsCompleted).toBe(15);
    expect(session.getSnapshot().phase).toBe("finished");
    // The clock starts at the first keystroke and the 15th word lands 14 s later.
    expect(result?.elapsedMs).toBe(14000);
    expect(result?.cpm).toBeCloseTo((60 * 60) / 14);
    expect(result?.grade).toBe("S");

    // Further input is ignored after finishing.
    input(session, words[15].spelling);
    expect(session.getSnapshot().wordsCompleted).toBe(15);
  });

  it("includes the whole final word even when it overshoots 60", () => {
    const clock = fakeClock(0);
    const words = Array.from({ length: 14 }, () => word("あいうえ"));
    words.push(word("あいうえおかきく")); // 8 kana → 56 + 8 = 64
    words.push(word("ん"));
    const session = new KanaSession({ words, mode: "ranked", now: clock.now });

    for (let i = 0; i < 14; i++) input(session, words[i].spelling);
    expect(session.getSnapshot().completedChars).toBe(56);
    expect(session.getSnapshot().phase).toBe("playing");
    input(session, words[14].spelling);
    const result = session.getResult();
    expect(result?.completedChars).toBe(64);
    expect(result?.wordsCompleted).toBe(15);
    expect(result?.finishReason).toBe("ranked-complete");
  });

  it("does not end practice at 60 kana", () => {
    const clock = fakeClock(0);
    const words = Array.from({ length: 20 }, () => word("あいうえ"));
    const session = new KanaSession({ words, mode: "practice", now: clock.now });
    for (let i = 0; i < 16; i++) input(session, words[i].spelling);
    expect(session.getSnapshot().phase).toBe("playing");
    expect(session.getSnapshot().completedChars).toBe(64);
    expect(session.getSnapshot().rankedComplete).toBe(false);
    expect(session.getSnapshot().progress).toBe(0);
  });

  it("ends a manually ended run with the correct prefix of the current word included", () => {
    const clock = fakeClock(0);
    const session = new KanaSession({ words: [word("ひかり"), word("そら")], mode: "practice", now: clock.now });
    input(session, "ひかり");
    clock.advance(1000);
    input(session, "そ");
    clock.advance(1000);
    session.end();
    const result = session.getResult();
    expect(result?.finishReason).toBe("ended");
    expect(result?.completedChars).toBe(3);
    expect(result?.correctChars).toBe(4);
    expect(result?.elapsedMs).toBe(2000);
    expect(result?.cpm).toBeCloseTo(120);
  });

  it("reports an unranked finish when a ranked run is ended early", () => {
    const clock = fakeClock(0);
    const session = new KanaSession({ words: [word("ひかり"), word("そら")], mode: "ranked", now: clock.now });
    input(session, "ひ");
    clock.advance(1000);
    session.end();
    const result = session.getResult();
    expect(result?.rankedComplete).toBe(false);
    expect(result?.finishReason).toBe("ended");
    // 1 kana in 1 s = 60 CPM → C, but it is not a ranked-complete run.
    expect(result?.grade).toBe("C");
  });

  it("exhausts a practice session when the deck runs out", () => {
    const clock = fakeClock(0);
    const session = new KanaSession({ words: [word("てすと", "テスト")], mode: "practice", now: clock.now });
    input(session, "てすと");
    const result = session.getResult();
    expect(result?.finishReason).toBe("exhausted");
    expect(result?.wordsCompleted).toBe(1);
    expect(result?.mode).toBe("practice");
  });

  it("handles optional flick-pad keys, modifiers and spaces", () => {
    const clock = fakeClock(0);
    const session = new KanaSession({ words: [word("じゅう とお", "十")], mode: "practice", now: clock.now });
    const keys: KeypadKey[] = [
      { type: "kana", char: "し" },
      { type: "dakuten" }, // じ
      { type: "kana", char: "ゆ" },
      { type: "small" }, // ゅ
      { type: "kana", char: "う" }, // じゅう
      { type: "space" },
      { type: "kana", char: "と" },
      { type: "kana", char: "お" },
    ];
    for (const key of keys) session.pressKey(key);
    expect(session.getSnapshot().wordsCompleted).toBe(1);
  });

  it("blocks optional pad input past the target and recovers with Backspace", () => {
    const clock = fakeClock(0);
    const session = new KanaSession({ words: [word("がっこう")], mode: "practice", now: clock.now });
    session.pressKey({ type: "kana", char: "か" });
    session.pressKey({ type: "dakuten" });
    expect(session.getSnapshot().rawInput).toBe("が");
    session.pressKey({ type: "kana", char: "つ" });
    session.pressKey({ type: "small" });
    session.pressKey({ type: "kana", char: "こ" });
    expect(session.getSnapshot().rawInput).toBe("がっこ");
    session.pressKey({ type: "kana", char: "こ" });
    session.pressKey({ type: "kana", char: "う" });
    expect(session.getSnapshot().rawInput).toBe("がっここ");
    session.pressKey({ type: "backspace" });
    session.pressKey({ type: "kana", char: "う" });
    expect(session.getSnapshot().rawInput).toBe("");
    expect(session.getSnapshot().wordsCompleted).toBe(1);
  });

  it("does not allow input after finishing and returns null result while playing", () => {
    const clock = fakeClock(0);
    const session = new KanaSession({ words: [word("あ")], mode: "practice", now: clock.now });
    expect(session.getResult()).toBeNull();
    input(session, "あ");
    input(session, "い");
    expect(session.getResult()?.wordsCompleted).toBe(1);
  });

  it("notifies subscribers and exposes a stable snapshot between changes", () => {
    const clock = fakeClock(0);
    const session = new KanaSession({ words: [word("ひかり")], mode: "practice", now: clock.now });
    let calls = 0;
    const unsubscribe = session.subscribe(() => {
      calls += 1;
    });
    const before = session.getSnapshot();
    input(session, "ひ");
    expect(calls).toBe(1);
    expect(session.getSnapshot()).not.toBe(before);
    unsubscribe();
    input(session, "ひか");
    expect(calls).toBe(1);
  });
});
