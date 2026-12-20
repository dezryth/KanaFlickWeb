import { describe, expect, it } from "vitest";
import { KanaSession } from "@/lib/session";
import type { WordEntry } from "@/lib/words";
import { CaptureInputController, type CaptureField } from "./captureInput";

const word = (spelling: string): WordEntry => ({
  word: null,
  spelling,
  definition: "test word",
  isKatakana: false,
});

function setup(spellings: string[] = ["ひかり", "ひかり", "そら"]) {
  const session = new KanaSession({
    words: spellings.map(word),
    mode: "ranked",
    now: () => 0,
  });
  const field: CaptureField = { value: "" };
  const controller = new CaptureInputController();
  return { session, field, controller };
}


describe("CaptureInputController", () => {
  it("clears the field after a normal (non-composing) word completion", () => {
    const { session, field, controller } = setup();
    field.value = "ひかり";
    expect(controller.handleInput(field, session)).toBe("key");

    expect(session.getSnapshot().wordsCompleted).toBe(1);
    expect(session.getSnapshot().rawInput).toBe("");
    expect(field.value).toBe("");
  });

  it("strips a stale composition replay before compositionend", () => {
    const { session, field, controller } = setup();
    field.value = "ひかり";
    expect(controller.handleInput(field, session)).toBe("key");
    expect(session.getSnapshot().wordsCompleted).toBe(1);
    expect(field.value).toBe("");

    // The IME restores the previous preedit before compositionend. It must not
    // be fed into the next prompt, even when the next target is identical.
    field.value = "ひかり";
    expect(controller.handleInput(field, session)).toBe("none");
    expect(field.value).toBe("");
    expect(session.getSnapshot().wordsCompleted).toBe(1);
    expect(session.getSnapshot().rawInput).toBe("");
  });

  it("ignores the committed replay after compositionend, then accepts new input", () => {
    const { session, field, controller } = setup();
    field.value = "ひかり";
    controller.handleInput(field, session);

    // Browser restores the previous word for the compositionend commit.
    field.value = "ひかり";
    controller.handleCompositionEnd(field);
    expect(field.value).toBe("");

    // Some browsers follow compositionend with one final replayed input event.
    field.value = "ひかり";
    expect(controller.handleInput(field, session)).toBe("none");
    expect(field.value).toBe("");
    expect(session.getSnapshot().wordsCompleted).toBe(1);
    expect(session.getSnapshot().rawInput).toBe("");

    field.value = "そ";
    expect(controller.handleInput(field, session)).toBe("key");
    expect(session.getSnapshot().rawInput).toBe("そ");
    expect(session.getSnapshot().wordsCompleted).toBe(1);
  });

  it("keeps input typed after a completed word inside the same composition", () => {
    const { session, field, controller } = setup(["ひかり", "そら"]);
    field.value = "ひかり";
    controller.handleInput(field, session);
    expect(session.getSnapshot().wordsCompleted).toBe(1);

    // Continuous IME preedit: the old word is still a prefix of the new value.
    field.value = "ひかりそ";
    expect(controller.handleInput(field, session)).toBe("key");
    expect(session.getSnapshot().rawInput).toBe("そ");
    expect(field.value).toBe("そ");

    field.value = "そら";
    expect(controller.handleInput(field, session)).toBe("key");
    expect(session.getSnapshot().wordsCompleted).toBe(2);
    expect(field.value).toBe("");
  });

  it("accepts a different first kana after a commit", () => {
    const { session, field, controller } = setup();
    field.value = "ひかり";
    controller.handleInput(field, session);
    controller.handleCompositionEnd(field);

    field.value = "そ";
    expect(controller.handleInput(field, session)).toBe("key");
    expect(session.getSnapshot().rawInput).toBe("そ");
  });

  it("handles both pre-commit replay and a fresh key immediately after commit", () => {
    const { session, field, controller } = setup();
    field.value = "ひかり";
    controller.handleInput(field, session);
    field.value = "ひかり";
    controller.handleInput(field, session);
    field.value = "ひかり";
    controller.handleCompositionEnd(field);
    expect(field.value).toBe("");
    field.value = "ひ";
    controller.handleInput(field, session);
    expect(session.getSnapshot().rawInput).toBe("ひ");
    expect(session.getSnapshot().wordsCompleted).toBe(1);
  });

  it("preserves a shared first kana and a genuine typo on the new field", () => {
    const { session, field, controller } = setup(["す", "すいみん"]);
    field.value = "す";
    controller.handleInput(field, session);
    const next = { value: "す" };
    controller.handleInput(next, session);
    expect(session.getSnapshot().rawInput).toBe("す");
    next.value = "すあ";
    controller.handleInput(next, session);
    expect(session.getSnapshot().rawInput).toBe("すあ");
  });
});
