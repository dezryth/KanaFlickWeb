import { sanitizeNickname } from "./share";

/**
 * Local-first persistence for personal bests, stats and settings. Keys are
 * versioned so the future cloud leaderboard can migrate without guesswork.
 */

export const STORAGE_KEYS = {
  records: "kanaflick.records.v1",
  stats: "kanaflick.stats.v1",
  settings: "kanaflick.settings.v1",
  nickname: "kanaflick.nickname.v1",
} as const;

export interface CpmRecord {
  cpm: number;
  /** ISO timestamp of the run. */
  date: string;
}

export type RecordStatus = "first" | "new-top" | "made-board" | "keep-trying";

export interface Stats {
  totalPracticeWords: number;
  totalRankedWords: number;
  totalRankedRuns: number;
  totalPracticeRuns: number;
}


export interface Settings {
  /** Practice only, mirroring the "Skip katakana words" switch in the app. */
  skipKatakanaPractice: boolean;
  sound: boolean;
  haptics: boolean;
  showDefinitions: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  skipKatakanaPractice: false,
  sound: true,
  haptics: true,
  showDefinitions: true,
};

export const EMPTY_STATS: Stats = {
  totalPracticeWords: 0,
  totalRankedWords: 0,
  totalRankedRuns: 0,
  totalPracticeRuns: 0,
};

/**
 * Pure version of CpmRecordService.StoreCpmRecordAsync: keeps the top three
 * records, reports whether the score is a new top record or made the board.
 */
export function rankNewRecord(
  existing: readonly CpmRecord[],
  cpm: number,
  date: string,
): { records: CpmRecord[]; status: RecordStatus } {
  const current = existing.filter((record) => Number.isFinite(record.cpm) && record.cpm > 0).slice();
  const highest = current.reduce<CpmRecord | null>((best, record) => (!best || record.cpm > best.cpm ? record : best), null);

  let status: RecordStatus = "keep-trying";
  if (!highest) {
    status = "first";
  } else if (Number(highest.cpm.toFixed(1)) < Number(cpm.toFixed(1))) {
    status = "new-top";
  } else if (current.length >= 3 && current.some((record) => Number(record.cpm.toFixed(1)) < Number(cpm.toFixed(1)))) {
    status = "made-board";
  }

  const records = [...current, { cpm, date }].sort((a, b) => b.cpm - a.cpm).slice(0, 3);
  return { records, status };
}

export function recordStatusHeadline(status: RecordStatus): string {
  switch (status) {
    case "first":
      return "First sprint complete";
    case "new-top":
      return "New personal best!";
    case "made-board":
      return "You made your top three!";
    default:
      return "Ranked run complete";
  }
}

/* -------------------------------------------------------------------------- */
/*  Browser storage                                                           */
/* -------------------------------------------------------------------------- */

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readJson<T>(key: string, fallback: T, validate: (value: unknown) => T | null): T {
  const store = storage();
  if (!store) return fallback;
  try {
    const raw = store.getItem(key);
    if (!raw) return fallback;
    return validate(JSON.parse(raw)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode / quota exceeded: scores simply won't persist.
  }
}

function validateRecords(value: unknown): CpmRecord[] | null {
  if (!Array.isArray(value)) return null;
  const records: CpmRecord[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as Partial<CpmRecord>;
    if (typeof record.cpm !== "number" || !Number.isFinite(record.cpm) || record.cpm <= 0) continue;
    if (typeof record.date !== "string") continue;
    records.push({ cpm: record.cpm, date: record.date });
  }
  return records.sort((a, b) => b.cpm - a.cpm).slice(0, 3);
}

function validateStats(value: unknown): Stats | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<Stats>;
  return {
    totalPracticeWords: Number.isFinite(v.totalPracticeWords) ? Math.max(0, Math.floor(v.totalPracticeWords as number)) : 0,
    totalRankedWords: Number.isFinite(v.totalRankedWords) ? Math.max(0, Math.floor(v.totalRankedWords as number)) : 0,
    totalRankedRuns: Number.isFinite(v.totalRankedRuns) ? Math.max(0, Math.floor(v.totalRankedRuns as number)) : 0,
    totalPracticeRuns: Number.isFinite(v.totalPracticeRuns) ? Math.max(0, Math.floor(v.totalPracticeRuns as number)) : 0,
  };
}

function validateSettings(value: unknown): Settings | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<Settings>;
  return {
    skipKatakanaPractice: Boolean(v.skipKatakanaPractice),
    sound: v.sound !== false,
    haptics: v.haptics !== false,
    showDefinitions: v.showDefinitions !== false,
  };
}

export function loadRecords(): CpmRecord[] {
  return readJson<CpmRecord[]>(STORAGE_KEYS.records, [], validateRecords);
}

/** Stores a ranked score, returning the updated top three and how it placed. */
export function recordRankedScore(cpm: number, date: Date = new Date()): { records: CpmRecord[]; status: RecordStatus } {
  const result = rankNewRecord(loadRecords(), cpm, date.toISOString());
  writeJson(STORAGE_KEYS.records, result.records);
  return result;
}

export function loadStats(): Stats {
  return readJson<Stats>(STORAGE_KEYS.stats, { ...EMPTY_STATS }, validateStats);
}

export function incrementStats(patch: Partial<Stats>): Stats {
  const current = loadStats();
  const next: Stats = {
    totalPracticeWords: current.totalPracticeWords + (patch.totalPracticeWords ?? 0),
    totalRankedWords: current.totalRankedWords + (patch.totalRankedWords ?? 0),
    totalRankedRuns: current.totalRankedRuns + (patch.totalRankedRuns ?? 0),
    totalPracticeRuns: current.totalPracticeRuns + (patch.totalPracticeRuns ?? 0),
  };
  writeJson(STORAGE_KEYS.stats, next);
  return next;
}

export function loadSettings(): Settings {
  return readJson<Settings>(STORAGE_KEYS.settings, { ...DEFAULT_SETTINGS }, validateSettings);
}

export function saveSettings(settings: Settings): void {
  writeJson(STORAGE_KEYS.settings, settings);
}

/** Returns the stored nickname, or "" when the player has never set one. */
export function loadNickname(): string {
  const store = storage();
  if (!store) return "";
  try {
    const value = store.getItem(STORAGE_KEYS.nickname);
    return value ? sanitizeNickname(value) : "";
  } catch {
    return "";
  }
}

export function saveNickname(nickname: string): void {
  const store = storage();
  if (!store) return;
  try {
    const trimmed = nickname.trim();
    if (!trimmed) {
      store.removeItem(STORAGE_KEYS.nickname);
      return;
    }
    store.setItem(STORAGE_KEYS.nickname, sanitizeNickname(trimmed));
  } catch {
    // ignore
  }
}
