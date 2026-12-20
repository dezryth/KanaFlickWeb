import { packGhost, unpackGhost, type Ghost } from "./ghost";
import { formatCpm, gradeForSpeed, RANK_GRADES } from "./ranks";

/**
 * Legacy cards are self-contained. Packed replays stay in the database. The checksum detects damage, not cheating. Ghost races
 * never enter the leaderboard.
 *
 * Binary layout (big-endian):
 *   0      version (1/2 score only, 3/4 with replay)
 *   1      grade index in RANK_GRADES (0 = S … 9 = F)
 *   2..3   CPM × 10          (uint16)
 *   4..5   seconds × 10      (uint16)
 *   6      words completed   (uint8)
 *   7      kana completed    (uint8; ranked finishes at 60+, max word = 10)
 *   8..9   days since 2024-01-01 (uint16)
 *   10     name length in UTF-8 bytes (uint8)
 *   11..   name bytes
 *   v2 and v4: global and country ranks (uint32 each), country (2 ASCII bytes); zero for unknown
 *   v3 and v4: packed ghost
 *   last   checksum (sum of all previous bytes mod 256)
 *
 * The grade is stored alongside the rounded CPM because the ladder uses the
 * unrounded score: 129.96 displays as 130.0 but is still an A+.
 */

export const MAX_NICKNAME_LENGTH = 18;
export const DEFAULT_NICKNAME = "Kana Flicker";

const MAX_NAME_BYTES = 72;
const DAY_MS = 86_400_000;
const DAY_EPOCH = Date.UTC(2024, 0, 1);
export interface CardRanks {
  global: number;
  country?: { code: string; rank: number };
}

export function cardRankLine(ranks: CardRanks): string {
  const local = ranks.country;
  const name = local && new Intl.DisplayNames(["en"], { type: "region" }).of(local.code);
  const country = local ? ` · ${name && name.length <= 16 ? name : local.code} #${local.rank}` : "";
  return `Global #${ranks.global}${country}`;
}

export interface ShareResultInput {
  ghost?: Ghost;
  ranks?: CardRanks;
  name?: string;
  cpm: number;
  seconds: number;
  words: number;
  kana: number;
  /** ISO calendar date, YYYY-MM-DD. Defaults to today (UTC). */
  date?: string;
}

export interface SharePayload {
  version: 1 | 2 | 3 | 4;
  ghost?: Ghost;
  ranks?: CardRanks;
  name: string;
  /** One-decimal CPM as displayed on the card. */
  cpm: number;
  seconds: number;
  words: number;
  kana: number;
  date: string;
  /** Grade from the unrounded score, so 129.96 can read 130.0 CPM but A+. */
  grade: string;
}

export interface Rival {
  ghost?: Ghost;
  name: string;
  cpm: number;
}

const encoder = new TextEncoder();

/** Trims, removes control characters, collapses spaces and caps at 18 characters. */
export function sanitizeNickname(input: unknown): string {
  if (typeof input !== "string") return DEFAULT_NICKNAME;
  const clean = input
    .normalize("NFC")
    .replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return DEFAULT_NICKNAME;
  const capped = Array.from(clean).slice(0, MAX_NICKNAME_LENGTH).join("").trim();
  return capped || DEFAULT_NICKNAME;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(value: string): Uint8Array | null {
  if (value.length === 0 || value.length > 1600 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function dateToDayIndex(date: string | undefined, now: Date): number {
  const input = date ?? now.toISOString().slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (!match) return clampInt((Date.now() - DAY_EPOCH) / DAY_MS, 0, 0xffff, 0);
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (!Number.isFinite(ms)) return 0;
  return clampInt((ms - DAY_EPOCH) / DAY_MS, 0, 0xffff, 0);
}

function dayIndexToDate(dayIndex: number): string {
  return new Date(DAY_EPOCH + dayIndex * DAY_MS).toISOString().slice(0, 10);
}

/** Packs a ranked result into a short, URL-safe code. */
export function encodeShareCode(input: ShareResultInput, now: Date = new Date()): string {
  let name = sanitizeNickname(input.name);
  let nameBytes = encoder.encode(name);
  while (nameBytes.length > MAX_NAME_BYTES) {
    name = Array.from(name).slice(0, -1).join("").trim();
    if (!name) {
      name = DEFAULT_NICKNAME;
      nameBytes = encoder.encode(name);
      break;
    }
    nameBytes = encoder.encode(name);
  }

  const cpmTenths = clampInt(input.cpm * 10, 1, 0xffff, 1);
  const timeTenths = clampInt(input.seconds * 10, 1, 0xffff, 1);
  const words = clampInt(input.words, 1, 0xff, 1);
  const kana = clampInt(input.kana, 60, 0xff, 60);
  const day = dateToDayIndex(input.date, now);
  const gradeIndex = Math.max(0, RANK_GRADES.findIndex((rank) => rank.grade === gradeForSpeed(input.cpm).grade));

  const replay = input.ghost ? packGhost(input.ghost) : [];
  const bytes = new Uint8Array(11 + nameBytes.length + (input.ranks ? 10 : 0) + replay.length + 1);
  bytes.set(replay, bytes.length - replay.length - 1);
  bytes[0] = (input.ranks ? 2 : 1) + (replay.length ? 2 : 0);
  bytes[1] = gradeIndex;
  bytes[2] = (cpmTenths >> 8) & 0xff;
  bytes[3] = cpmTenths & 0xff;
  bytes[4] = (timeTenths >> 8) & 0xff;
  bytes[5] = timeTenths & 0xff;
  bytes[6] = words;
  bytes[7] = kana;
  bytes[8] = (day >> 8) & 0xff;
  bytes[9] = day & 0xff;
  bytes[10] = nameBytes.length;
  bytes.set(nameBytes, 11);
  if (input.ranks) {
    const view = new DataView(bytes.buffer, 11 + nameBytes.length);
    view.setUint32(0, input.ranks.global);
    const local = input.ranks.country;
    if (local) {
      view.setUint32(4, local.rank);
      view.setUint8(8, local.code.charCodeAt(0));
      view.setUint8(9, local.code.charCodeAt(1));
    }
  }

  let sum = 0;
  for (let i = 0; i < bytes.length - 1; i++) sum = (sum + bytes[i]) & 0xff;
  bytes[bytes.length - 1] = sum;
  return bytesToBase64Url(bytes);
}

/** Decodes a share code. Returns null for anything malformed or tampered with. */
export function decodeShareCode(code: string): SharePayload | null {
  const bytes = base64UrlToBytes(code);
  if (!bytes || bytes.length < 13) return null;
  const version = bytes[0];
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4) return null;

  let sum = 0;
  for (let i = 0; i < bytes.length - 1; i++) sum = (sum + bytes[i]) & 0xff;
  if (sum !== bytes[bytes.length - 1]) return null;

  const gradeRank = RANK_GRADES[bytes[1]];
  if (!gradeRank) return null;
  const cpmTenths = (bytes[2] << 8) | bytes[3];
  const timeTenths = (bytes[4] << 8) | bytes[5];
  const words = bytes[6];
  const kana = bytes[7];
  const day = (bytes[8] << 8) | bytes[9];
  const nameLength = bytes[10];
  if (nameLength === 0 || nameLength > MAX_NAME_BYTES) return null;
  const ranked = version === 2 || version === 4;
  const offset = 11 + nameLength + (ranked ? 10 : 0);
  if (bytes.length <= offset || (version < 3 && bytes.length !== offset + 1)) return null;
  const ghost = version >= 3 ? unpackGhost(bytes.subarray(offset, -1), words, kana, timeTenths / 10) : null;
  if (version >= 3 && !ghost) return null;
  let ranks: CardRanks | undefined;
  if (ranked) {
    const view = new DataView(bytes.buffer, 11 + nameLength);
    const global = view.getUint32(0);
    const rank = view.getUint32(4);
    const code = String.fromCharCode(view.getUint8(8), view.getUint8(9));
    if (!global || (rank ? !/^[A-Z]{2}$/.test(code) : view.getUint16(8) !== 0)) return null;
    ranks = { global, country: rank ? { rank, code } : undefined };
  }
  if (cpmTenths === 0 || timeTenths === 0 || words === 0 || kana < 60) return null;

  let decodedName: string;
  try {
    decodedName = new TextDecoder("utf-8", { fatal: true }).decode(bytes.slice(11, 11 + nameLength));
  } catch {
    return null;
  }
  const name = sanitizeNickname(decodedName);

  return {
    version,
    ...(ghost ? { ghost } : {}),
    ranks,
    name,
    cpm: cpmTenths / 10,
    seconds: timeTenths / 10,
    words,
    kana,
    date: dayIndexToDate(day),
    grade: gradeRank.grade,
  };
}

export function sharePath(code: string): string {
  return `/r/${code}`;
}

/** Builds the `/play` link that lets a friend race this exact CPM. */
export function challengeHref(rival: Rival): string {
  const cpm = (Math.round(rival.cpm * 10) / 10).toFixed(1);
  return `/play?mode=ranked&vs=${cpm}&name=${encodeURIComponent(sanitizeNickname(rival.name))}`;
}

export function raceRival(code: string | null): Rival | null {
  const payload = code && decodeShareCode(code);
  return payload && payload.ghost ? { name: payload.name, cpm: payload.cpm, ghost: payload.ghost } : null;
}

/** Parses `?vs=` and `?name=` challenge parameters from the play page. */
export function parseRival(rawVs: string | string[] | null | undefined, rawName?: string | string[] | null): Rival | null {
  const vs = Array.isArray(rawVs) ? rawVs[0] : rawVs;
  if (!vs) return null;
  const cpm = Number(vs);
  if (!Number.isFinite(cpm) || cpm <= 0 || cpm > 500) return null;
  const raw = Array.isArray(rawName) ? rawName[0] : rawName;
  return {
    name: sanitizeNickname(raw && raw.trim() ? raw : "Rival"),
    cpm: Math.round(cpm * 10) / 10,
  };
}

/** Social copy for a completed ranked result. */
export function buildShareText(payload: Pick<SharePayload, "cpm" | "seconds" | "grade" | "ghost">): string {
  if (payload.ghost) return `Race my ghost on KanaFlick! Same words, same finish line. Can you beat ${(payload.ghost.finish / 1000).toFixed(3)}s?`;
  return `I hit ${payload.grade} rank on KanaFlick — ${formatCpm(payload.cpm)} CPM in the 60-kana sprint (${payload.seconds.toFixed(1)}s). Think you can flick faster?`;
}

/** The example result used on the landing page and in docs. */
export const SAMPLE_RESULT: ShareResultInput = {
  name: "Kana Flicker",
  cpm: 128.4,
  seconds: 28,
  words: 16,
  kana: 62,
  date: "2026-12-20",
};
