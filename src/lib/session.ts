import { applyKeypadKey, type KeypadKey } from "./keypad";
import { correctPrefix, matchScript } from "./kana";
import { calculateCpm, gradeForSpeed, RANKED_CHARACTER_LIMIT } from "./ranks";
import type { WordEntry } from "./words";

/**
 * KanaSession is a framework-free state machine for one practice or ranked run.
 * It ports the scoring rules from KanaFlick's PracticeViewModel, SessionManager
 * and CustomEntry:
 *
 *  - the clock starts with the first character and stops while paused,
 *  - after a resume, the clock restarts with the next character,
 *  - only the correct prefix of the current word counts,
 *  - ranked ends when the word that takes the total to 60+ kana is finished,
 *    and every kana in that final word counts,
 *  - CPM = correct kana × 60 ÷ active seconds, using the unrounded value for
 *    the grade; typos simply cost time.
 */

export type SessionMode = "practice" | "ranked";
export type SessionPhase = "playing" | "paused" | "finished";
export type FinishReason = "ranked-complete" | "ended" | "exhausted";

export interface SessionSnapshot {
  mode: SessionMode;
  phase: SessionPhase;
  paused: boolean;
  currentWord: WordEntry | null;
  nextWord: WordEntry | null;
  rawInput: string;
  convertedInput: string;
  prefixLength: number;
  wordsCompleted: number;
  completedChars: number;
  /** Completed kana plus the correct prefix of the word in progress. */
  correctChars: number;
  elapsedMs: number;
  cpm: number;
  grade: string;
  /** 0–1 ranked progress; 0 in practice. */
  progress: number;
  limit: number;
  /** True while the stopwatch is running for the current typing segment. */
  timerRunning: boolean;
  finishReason: FinishReason | null;
  rankedComplete: boolean;
}

export interface RunResult {
  mode: SessionMode;
  finishReason: FinishReason;
  cpm: number;
  grade: string;
  elapsedMs: number;
  wordsCompleted: number;
  completedChars: number;
  correctChars: number;
  rankedComplete: boolean;
}

export interface KanaSessionOptions {
  words: readonly WordEntry[];
  mode: SessionMode;
  limit?: number;
  refill?: () => WordEntry[];
  now?: () => number;
}

const MAX_IME_INPUT = 64;

export class KanaSession {
  private words: readonly WordEntry[];
  private readonly refill?: () => WordEntry[];
  private readonly mode: SessionMode;
  private readonly limit: number;
  private readonly now: () => number;

  private index = 0;
  private wordsCompleted = 0;
  private completedChars = 0;
  private prefixLength = 0;
  private rawInput = "";
  private convertedInput = "";

  private phase: SessionPhase = "playing";
  private finishReason: FinishReason | null = null;
  private timerStartedAt: number | null = null;
  private elapsedAccumMs = 0;

  private readonly listeners = new Set<() => void>();
  private snapshot: SessionSnapshot;

  constructor(options: KanaSessionOptions) {
    this.words = options.words;
    if (options.mode === "practice") this.refill = options.refill;
    this.mode = options.mode;
    this.limit = options.limit ?? RANKED_CHARACTER_LIMIT;
    this.now = options.now ?? (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));

    if (this.words.length === 0) {
      this.phase = "finished";
      this.finishReason = "exhausted";
    }
    this.snapshot = this.buildSnapshot();
  }

  /** Stable subscribe function for React's useSyncExternalStore. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** The latest immutable snapshot. */
  getSnapshot = (): SessionSnapshot => this.snapshot;

  /** Recomputes the running clock and notifies subscribers (call ~10×/second). */
  tick = (): void => {
    if (this.phase === "playing" && this.timerStartedAt !== null) {
      this.rebuildAndEmit();
    }
  };

  get currentWord(): WordEntry | null {
    return this.words[this.index] ?? null;
  }

  /** Map absolute ghost progress back to the word and the next kana. */
  wordAtPosition(position: number) {
    for (const { spelling } of this.words) {
      if (position < spelling.length) return { spelling, offset: position };
      position -= spelling.length;
    }
    return null;
  }

  private advanceWord() {
    this.rawInput = "";
    this.convertedInput = "";
    this.prefixLength = 0;
    this.index++;
    if (this.index >= this.words.length && this.refill) {
      this.words = this.refill();
      this.index = 0;
    }
  }

  skipPracticeWord() {
    if (!this.refill || this.phase !== "playing") return;
    this.advanceWord();
    this.rebuildAndEmit();
  }

  /** Replaces the input buffer from the native Japanese keyboard / IME. */
  setInput(value: string): void {
    if (this.phase !== "playing") return;
    const word = this.currentWord;
    if (!word) return;

    const next = value.replace(/[\r\n]/g, "").slice(0, MAX_IME_INPUT);
    // An IME Backspace in an already-empty field must not start the clock.
    if (next.length === 0 && this.rawInput.length === 0) return;

    if (this.timerStartedAt === null) {
      this.timerStartedAt = this.now();
    }

    const target = word.spelling;
    const converted = matchScript(next, target);
    const prefix = correctPrefix(converted, target).length;

    if (prefix === target.length) {
      // Word complete. Any trailing characters beyond the target are ignored,
      // matching CustomEntry.ProcessInput in the mobile app.
      this.wordsCompleted += 1;
      this.completedChars += target.length;
      this.advanceWord();

      if (this.mode === "ranked" && this.completedChars >= this.limit) {
        this.freezeClock();
        this.phase = "finished";
        this.finishReason = "ranked-complete";
      } else if (this.index >= this.words.length) {
        this.freezeClock();
        this.phase = "finished";
        this.finishReason = "exhausted";
      }
      this.rebuildAndEmit();
      return;
    }

    this.rawInput = next;
    this.convertedInput = converted;
    this.prefixLength = prefix;
    this.rebuildAndEmit();
  }

  /**
   * Applies a key from the OPTIONAL built-in flick pad to the raw input buffer.
   * The default input path is setInput() from the device's own keyboard/IME.
   */
  pressKey(key: KeypadKey): void {
    if (this.phase !== "playing") return;
    const word = this.currentWord;
    if (!word) return;
    const next = applyKeypadKey(this.rawInput, key, { maxLength: word.spelling.length });
    if (next === this.rawInput) return;
    this.setInput(next);
  }

  pause(): void {
    if (this.phase !== "playing") return;
    this.freezeClock();
    this.phase = "paused";
    this.rebuildAndEmit();
  }

  resume(): void {
    if (this.phase !== "paused") return;
    // The clock restarts on the next character, just like the mobile app.
    this.timerStartedAt = null;
    this.phase = "playing";
    this.rebuildAndEmit();
  }

  end(): void {
    if (this.phase === "finished") return;
    this.freezeClock();
    this.phase = "finished";
    this.finishReason = "ended";
    this.rebuildAndEmit();
  }

  getResult(): RunResult | null {
    if (this.phase !== "finished") return null;
    const s = this.snapshot;
    return {
      mode: s.mode,
      finishReason: s.finishReason ?? "ended",
      cpm: s.cpm,
      grade: s.grade,
      elapsedMs: s.elapsedMs,
      wordsCompleted: s.wordsCompleted,
      completedChars: s.completedChars,
      correctChars: s.correctChars,
      rankedComplete: s.rankedComplete,
    };
  }

  /* ---------------------------------------------------------------------- */

  private freezeClock(): void {
    if (this.timerStartedAt !== null) {
      this.elapsedAccumMs += Math.max(0, this.now() - this.timerStartedAt);
      this.timerStartedAt = null;
    }
  }

  private elapsedMs(): number {
    return this.elapsedAccumMs + (this.timerStartedAt !== null ? Math.max(0, this.now() - this.timerStartedAt) : 0);
  }

  private buildSnapshot(): SessionSnapshot {
    const word = this.currentWord;
    const nextWord = this.words[this.index + 1] ?? null;
    const elapsed = this.elapsedMs();
    const correctChars = this.completedChars + this.prefixLength;
    const cpm = calculateCpm(correctChars, elapsed / 1000);
    const rankedComplete = this.mode === "ranked" && this.finishReason === "ranked-complete";
    const progress = this.mode === "ranked" ? Math.min(1, correctChars / this.limit) : 0;

    return {
      mode: this.mode,
      phase: this.phase,
      paused: this.phase === "paused",
      currentWord: word,
      nextWord,
      rawInput: this.rawInput,
      convertedInput: this.convertedInput,
      prefixLength: this.prefixLength,
      wordsCompleted: this.wordsCompleted,
      completedChars: this.completedChars,
      correctChars,
      elapsedMs: elapsed,
      cpm,
      grade: gradeForSpeed(cpm).grade,
      progress,
      limit: this.limit,
      timerRunning: this.timerStartedAt !== null,
      finishReason: this.finishReason,
      rankedComplete,
    };
  }

  private rebuildAndEmit(): void {
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) listener();
  }
}
