import { matchScript } from "@/lib/kana";

export interface CaptureField {
  value: string;
}

export interface CaptureEngineSnapshot {
  currentWord: { spelling: string } | null;
  rawInput: string;
  wordsCompleted: number;
  phase: string;
}

export interface CaptureEngine {
  setInput(value: string): void;
  getSnapshot(): CaptureEngineSnapshot;
}

export type CaptureSignal = "key" | "erase" | "none";

// An IME may send the entire marked string to the next focused field,
// even after compositionend and a new compositionstart. Track the text
// across that handoff instead of assuming a particular event order or delay.
export class CaptureInputController {
  private prefixes: string[] = [];
  private previousField: CaptureField | null = null;
  private accepted = "";

  reset(): void {
    this.prefixes = [];
    this.previousField = null;
    this.accepted = "";
  }

  handleCompositionEnd(field: CaptureField): void {
    if (this.prefixes.includes(field.value)) field.value = this.accepted;
  }

  handleInput(field: CaptureField, engine: CaptureEngine): CaptureSignal {
    const before = engine.getSnapshot();
    const incoming = field.value;
    const target = before.currentWord?.spelling ?? "";
    const prefix = this.prefixes.find(text => incoming.startsWith(text));
    let value = incoming;

    if (prefix) {
      // A short word can legitimately be the beginning of the next one.
      // Prefer a matching fresh reading, but never count a replay on the
      // original field as a second completion.
      const fresh = field !== this.previousField && target.startsWith(matchScript(incoming, target));
      if (!fresh) {
        value = incoming.slice(prefix.length);
        if (!value) {
          field.value = before.rawInput;
          return "none";
        }
      } else {
        this.prefixes = [];
      }
    } else if (incoming) {
      // A clean keystroke ends the carryover. Keep genuine typos editable.
      this.prefixes = [];
    }

    engine.setInput(value);
    const after = engine.getSnapshot();
    this.accepted = after.rawInput;
    if (after.wordsCompleted > before.wordsCompleted) {
      // Some keyboards retain several words, others just the latest one.
      this.prefixes = incoming === value ? [value] : [incoming, value];
      this.previousField = field;
    }
    if (field.value !== after.rawInput) field.value = after.rawInput;
    return value ? "key" : "erase";
  }
}
