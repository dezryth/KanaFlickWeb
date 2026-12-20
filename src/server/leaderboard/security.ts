import { createHash, randomBytes, randomUUID } from "node:crypto";
import { sanitizeNickname } from "../../lib/share";
import {
  MAX_CPM,
  MAX_RANKED_KANA,
  MAX_SPRINT_OVERHEAD_MS,
  MIN_SPRINT_ELAPSED_MS,
  RANKED_KANA,
  TIMING_GRACE,
} from "./config";

/** Tag alphabet excludes visually confusable characters (0/O, 1/I/L). */
const TAG_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const TAG_LENGTH = 4;

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,256}$/;
const TAG_PATTERN = /^[A-HJ-KM-NP-Z2-9]{4}$/;

/** 32 random bytes -> 43-character base64url token. */
export function generateSecureToken(): string {
  return randomBytes(32).toString("base64url");
}

export function generateId(): string {
  return randomUUID();
}

/** Deterministic one-way hash used for cookies and sprint tokens at rest. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function isPlausibleToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

export function isValidTag(value: unknown): value is string {
  return typeof value === "string" && TAG_PATTERN.test(value);
}

export function generateTag(bytes: (size: number) => Uint8Array = randomBytes): string {
  const buffer = bytes(TAG_LENGTH);
  let tag = "";
  for (let i = 0; i < TAG_LENGTH; i += 1) {
    tag += TAG_ALPHABET[buffer[i] % TAG_ALPHABET.length];
  }
  return tag;
}

/**
 * Sanitises a display name with the same limits as the share cards (NFC,
 * stripped control characters, collapsed whitespace, capped at 18 chars).
 * Returns null when the caller supplied a non-string value.
 */
export function sanitizeDisplayName(input: unknown): string | null {
  if (typeof input !== "string") return null;
  return sanitizeNickname(input);
}

/** Key used to decide whether two names are duplicates (case-insensitive). */
export function nameKeyFor(name: string): string {
  return name.normalize("NFC").toLowerCase();
}

/** Public leaderboard name: display name plus its unique per-name tag. */
export function formatLeaderboardName(name: string, tag: string): string {
  return `${name} #${tag}`;
}

export interface ValidatedSprintScore {
  elapsedMs: number;
  /** Minimum server time needed to legitimately finish at the claimed CPM. */
  requiredElapsedMs: number;
}

/**
 * Validates a claimed CPM against server-measured sprint time.
 *
 * `elapsedMs` is measured from when the server issued the sprint token to when
 * the finish request arrives. It includes:
 *   - the player's delay before the first keystroke,
 *   - network/UI latency around start and finish, and
 *   - active typing time.
 *
 * Active typing time for a sprint of `k` kana (60 <= k <= 69, because the
 * final word can carry the total past 60) at the claimed CPM is
 * `k * 60_000 / cpm`. Bounds:
 *   - Lower: the server window cannot be shorter than the time needed for the
 *     minimum 60 kana, minus a 5% grace for CPM rounding and clock granularity.
 *   - Upper: the server window cannot exceed the time for the maximum 69 kana
 *     plus a 5% grace and MAX_SPRINT_OVERHEAD_MS for network and first-key
 *     delay. Without this cap a cheater could open a sprint, wait arbitrarily
 *     long, then claim 600 CPM.
 */
export function validateSprintScore(params: {
  cpm: number;
  elapsedMs: number;
  minElapsedMs?: number;
  maxCpm?: number;
  grace?: number;
  maxKana?: number;
  maxOverheadMs?: number;
}): ValidatedSprintScore | null {
  const { cpm, elapsedMs } = params;
  const minElapsedMs = params.minElapsedMs ?? MIN_SPRINT_ELAPSED_MS;
  const maxCpm = params.maxCpm ?? MAX_CPM;
  const grace = params.grace ?? TIMING_GRACE;
  const maxKana = params.maxKana ?? MAX_RANKED_KANA;
  const maxOverheadMs = params.maxOverheadMs ?? MAX_SPRINT_OVERHEAD_MS;

  if (!Number.isFinite(cpm) || cpm <= 0) return null;
  if (!Number.isFinite(elapsedMs) || elapsedMs < minElapsedMs) return null;
  if (cpm > maxCpm) return null;

  const requiredElapsedMs = (RANKED_KANA * 60 * 1_000) / cpm;
  if (elapsedMs * grace < requiredElapsedMs) return null;

  const maxActiveMs = (maxKana * 60 * 1_000) / cpm;
  const maxElapsedMs = maxActiveMs * grace + maxOverheadMs;
  if (elapsedMs > maxElapsedMs) return null;

  return { elapsedMs, requiredElapsedMs };
}
