/**
 * Native Japanese IMEs keep their own composition buffer alongside the input
 * element. When a word completes mid-composition, blindly assigning
 * `field.value = ""` can be undone by the browser on `compositionend` (or by a
 * trailing input event), replaying the previous word into the next prompt.
 *
 * This controller keeps the field's DOM value in sync with the session while
 * discarding that composition replay. It only mutates `field.value` and never
 * blurs or refocuses, so the native keyboard stays open.
 */

export interface CaptureField {
  value: string;
}

export interface CaptureEngineSnapshot {
  rawInput: string;
  wordsCompleted: number;
  phase: string;
}

export interface CaptureEngine {
  setInput(value: string): void;
  getSnapshot(): CaptureEngineSnapshot;
}

export type CaptureSignal = "key" | "erase" | "none";

type TimerHandle = ReturnType<typeof setTimeout>;

export class CaptureInputController {
  private composing = false;
  /** Text from a word completed mid-composition, replayed by the browser. */
  private discardedCompositionPrefix: string | null = null;
  /** Set after a discarded composition ends so its trailing input is ignored. */
  private suppressNextInput = false;
  private replayTimer: TimerHandle | null = null;

  constructor(
    private readonly schedule: (callback: () => void, ms: number) => TimerHandle = (callback, ms) =>
      setTimeout(callback, ms),
    private readonly cancel: (handle: TimerHandle) => void = (handle) => clearTimeout(handle),
  ) {}

  reset(): void {
    this.composing = false;
    this.discardedCompositionPrefix = null;
    this.suppressNextInput = false;
    this.clearReplayTimer();
  }

  dispose(): void {
    this.reset();
  }

  handleCompositionStart(): void {
    this.composing = true;
    this.discardedCompositionPrefix = null;
    this.suppressNextInput = false;
    this.clearReplayTimer();
  }

  handleCompositionEnd(field: CaptureField): void {
    this.composing = false;
    if (this.discardedCompositionPrefix === null) return;
    field.value = "";
    // Some browsers dispatch one more input event with the committed preedit
    // after compositionend. Ignore it, but let the real next keystroke through.
    this.suppressNextInput = true;
    this.clearReplayTimer();
    this.replayTimer = this.schedule(() => {
      this.suppressNextInput = false;
      this.discardedCompositionPrefix = null;
      this.replayTimer = null;
    }, 0);
  }

  handleInput(field: CaptureField, engine: CaptureEngine): CaptureSignal {
    if (this.suppressNextInput) {
      this.suppressNextInput = false;
      this.clearReplayTimer();
      // A new, distinct key may arrive in the same event loop turn.
      if (field.value === this.discardedCompositionPrefix || !field.value) {
        this.discardedCompositionPrefix = null;
        field.value = "";
        return "none";
      }
    }

    let value = field.value;
    if (this.discardedCompositionPrefix !== null) {
      // The composition was cancelled by clearing the field and the user has
      // started fresh input, or the browser is replaying the old preedit.
      if (value.length === 0) return "none";
      if (value.startsWith(this.discardedCompositionPrefix)) {
        const residual = value.slice(this.discardedCompositionPrefix.length);
        if (residual.length === 0) {
          field.value = "";
          return "none";
        }
        this.discardedCompositionPrefix = null;
        value = residual;
      } else {
        this.discardedCompositionPrefix = null;
      }
    }

    const before = engine.getSnapshot();
    engine.setInput(value);
    const after = engine.getSnapshot();
    const completedWord = after.wordsCompleted > before.wordsCompleted;
    const finished = before.phase !== "finished" && after.phase === "finished";

    if ((completedWord || finished) && this.composing) {
      // Clearing the field now cancels the native composition in most
      // browsers; if it does not, remember the stale preedit to strip later.
      const staleValue = field.value;
      field.value = "";
      this.discardedCompositionPrefix = staleValue;
    } else if (field.value !== after.rawInput) {
      field.value = after.rawInput;
    }

    if (value.length === 0) return "erase";
    return "key";
  }

  private clearReplayTimer(): void {
    if (this.replayTimer === null) return;
    this.cancel(this.replayTimer);
    this.replayTimer = null;
  }
}
