import { toggleDakuten, toggleSmall } from "./kana";

/**
 * Classic Japanese 12-key flick layout:
 *
 *   あ  か  さ
 *   た  な  は
 *   ま  や  ら
 *   小  わ  ゛
 *
 * Tap types the centre kana. Flick left / up / right / down for the other
 * members of the family. 小 toggles small kana and ゛ cycles dakuten /
 * handakuten on the final character. Space and backspace live in the footer.
 *
 * This powers the OPTIONAL built-in flick pad. The default way to play is with
 * the device's own Japanese flick keyboard or IME.
 */

export type FlickDirection = "left" | "up" | "right" | "down";
export type Direction = FlickDirection | "tap";

export interface FlickKeyDef {
  id: string;
  /** The kana shown in the middle of the keycap. */
  center: string;
  up?: string;
  left?: string;
  right?: string;
  down?: string;
  kind: "kana" | "small" | "dakuten";
}

export const FLICK_KEYS: readonly FlickKeyDef[] = [
  { id: "a", center: "あ", left: "い", up: "う", right: "え", down: "お", kind: "kana" },
  { id: "ka", center: "か", left: "き", up: "く", right: "け", down: "こ", kind: "kana" },
  { id: "sa", center: "さ", left: "し", up: "す", right: "せ", down: "そ", kind: "kana" },
  { id: "ta", center: "た", left: "ち", up: "つ", right: "て", down: "と", kind: "kana" },
  { id: "na", center: "な", left: "に", up: "ぬ", right: "ね", down: "の", kind: "kana" },
  { id: "ha", center: "は", left: "ひ", up: "ふ", right: "へ", down: "ほ", kind: "kana" },
  { id: "ma", center: "ま", left: "み", up: "む", right: "め", down: "も", kind: "kana" },
  { id: "ya", center: "や", up: "ゆ", right: "よ", kind: "kana" },
  { id: "ra", center: "ら", left: "り", up: "る", right: "れ", down: "ろ", kind: "kana" },
  { id: "small", center: "小", kind: "small" },
  { id: "wa", center: "わ", left: "を", up: "ん", right: "ー", kind: "kana" },
  { id: "dakuten", center: "゛", kind: "dakuten" },
];

/** Kana produced by a key in a given direction. Falls back to the centre kana. */
export function kanaForKey(key: FlickKeyDef, direction: Direction = "tap"): string {
  if (key.kind !== "kana" || direction === "tap") return key.center;
  return key[direction] ?? key.center;
}

export type KeypadKey =
  | { type: "kana"; char: string }
  | { type: "space" }
  | { type: "backspace" }
  | { type: "dakuten" }
  | { type: "small" };

export function keyForFlick(key: FlickKeyDef, direction: Direction = "tap"): KeypadKey {
  if (key.kind === "small") return { type: "small" };
  if (key.kind === "dakuten") return { type: "dakuten" };
  return { type: "kana", char: kanaForKey(key, direction) };
}

export interface KeypadEditOptions {
  /** Do not append beyond this many characters (toggles and backspace still work). */
  maxLength?: number;
}

/**
 * Applies a flick-pad key to a raw (hiragana) input buffer. This is a pure
 * function so both the game session and the landing-page sandbox share it.
 */
export function applyKeypadKey(raw: string, key: KeypadKey, options: KeypadEditOptions = {}): string {
  const { maxLength } = options;
  if (key.type === "backspace") {
    return raw.length > 0 ? raw.slice(0, -1) : raw;
  }
  if (key.type === "dakuten" || key.type === "small") {
    if (raw.length === 0) return raw;
    const last = raw.slice(-1);
    const next = key.type === "dakuten" ? toggleDakuten(last) : toggleSmall(last);
    return raw.slice(0, -1) + next;
  }
  const char = key.type === "space" ? " " : key.char;
  if (char.length === 0) return raw;
  if (maxLength !== undefined && raw.length >= maxLength) return raw;
  return raw + char;
}

/** Accessible description of a key's flick gestures. */
export function describeKey(key: FlickKeyDef): string {
  if (key.kind === "small") return "小: tap to switch the last kana between small and full size";
  if (key.kind === "dakuten") return "゛: tap to cycle dakuten and handakuten on the last kana";
  const parts = [`tap for ${key.center}`];
  if (key.left) parts.push(`flick left for ${key.left}`);
  if (key.up) parts.push(`flick up for ${key.up}`);
  if (key.right) parts.push(`flick right for ${key.right}`);
  if (key.down) parts.push(`flick down for ${key.down}`);
  return `${key.center} key: ${parts.join(", ")}`;
}
