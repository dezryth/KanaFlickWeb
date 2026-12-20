import type { SessionMode } from "./session";

/**
 * The 8,337-entry kana dictionary is reused verbatim from the KanaFlick mobile
 * app (KanaFlick/Resources/Raw/words.json). Keys stay in their original shape
 * on the wire; the app works with this small normalised model.
 */
export interface WordEntry {
  word: string | null;
  spelling: string;
  definition: string;
  isKatakana: boolean;
}

interface RawWordEntry {
  Word?: string | null;
  Spelling?: string | null;
  Definition?: string | null;
  IsKatakana?: boolean | null;
}

export const WORD_COUNT = 8337;

export function normalizeWords(raw: unknown): WordEntry[] {
  if (!Array.isArray(raw)) throw new Error("words.json must contain an array");
  const words: WordEntry[] = [];
  for (const item of raw as RawWordEntry[]) {
    if (!item || typeof item.Spelling !== "string" || item.Spelling.length === 0) continue;
    // One source entry (より、ほう) uses a Japanese comma, which a 10-key flick
    // keyboard has no key for. It becomes a space so the word stays typeable
    // on every Japanese keyboard and the dictionary keeps all 8,337 entries.
    const spelling = item.Spelling.replace(/、/g, " ").replace(/\s+/g, " ").trim();
    if (spelling.length === 0 || spelling.length > 24) continue;
    // Defensive: every prompt must be typeable with kana, ー, or the space key.
    if (!/^[\u3040-\u309f\u30a0-\u30ffー ]+$/.test(spelling)) continue;
    const word = typeof item.Word === "string" && item.Word.trim().length > 0 ? item.Word.trim() : null;
    const definition = typeof item.Definition === "string" ? item.Definition.trim() : "";
    words.push({
      word,
      spelling,
      definition,
      isKatakana: Boolean(item.IsKatakana),
    });
  }
  return words;
}

/** Fisher–Yates shuffle on a copy of the input. */
export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface DeckOptions {
  /** Practice only: skip words flagged as katakana, like the in-app setting. */
  skipKatakana?: boolean;
  rng?: () => number;
}

/** Build a shuffled deck for a run. Ranked always includes every word. */
export function buildDeck(words: readonly WordEntry[], mode: SessionMode, options: DeckOptions = {}): WordEntry[] {
  const pool = mode === "practice" && options.skipKatakana ? words.filter((word) => !word.isKatakana) : words;
  return shuffle(pool, options.rng);
}

let wordsPromise: Promise<WordEntry[]> | null = null;

const WORDS_TIMEOUT_MS = 12_000;

/**
 * Loads the bundled dictionary once in the browser (cached by the service worker too).
 * A stalled request aborts after 12 seconds so the lobby can show its retry
 * state instead of sitting on "Warming up 8,337 words…" forever.
 */
export function loadWords(): Promise<WordEntry[]> {
  if (!wordsPromise) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), WORDS_TIMEOUT_MS);
    wordsPromise = fetch("/data/words.json", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load words.json (${response.status})`);
        return response.json();
      })
      .then(normalizeWords)
      .finally(() => clearTimeout(timer))
      .catch((error: unknown) => {
        wordsPromise = null;
        throw error;
      });
  }
  return wordsPromise;
}
