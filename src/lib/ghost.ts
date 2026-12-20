import { WORD_COUNT, type WordEntry } from "./words";

export interface Split { ms: number; position: number }
export interface Ghost {
  ids: number[];
  splits: Split[];
  total: number;
  finish: number;
}

// Dictionary v1 uses the original words.json ordering. Keep IDs stable when adding words.
export function raceDeck(words: WordEntry[], ghost: Ghost) {
  const deck = ghost.ids.map(id => words[id]);
  let count = 0;
  for (const word of deck) {
    if (!word || count >= 60) return null;
    count += word.spelling.length;
  }
  return count === ghost.total ? deck : null;
}

export function positionAt(splits: Split[], ms: number) {
  let lo = 0, hi = splits.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (splits[mid].ms <= ms) lo = mid + 1;
    else hi = mid;
  }
  return splits[lo - 1]?.position ?? 0;
}

// Absolute positions preserve backtracking and multi-kana IME commits.
// Millisecond deltas use a variable number of bytes.
export function packGhost(ghost: Ghost): number[] {
  const out = [1];
  for (const id of ghost.ids) out.push(id >> 8, id & 255);
  let previous = 0;
  for (const { ms, position } of ghost.splits) {
    out.push(position);
    let delta = ms - previous;
    while (delta >= 128) {
      out.push((delta & 127) | 128);
      delta >>>= 7;
    }
    out.push(delta);
    previous = ms;
  }
  return out;
}

export function unpackGhost(bytes: Uint8Array, words: number, total: number, seconds: number): Ghost | null {
  if (bytes[0] !== 1 || total < 60 || total > 69 || words > 60 || !words) return null;
  let i = 1;
  const ids: number[] = [];
  for (let n = 0; n < words; n++) {
    const id = bytes[i++] * 256 + bytes[i++];
    if (!(id < WORD_COUNT)) return null;
    ids.push(id);
  }
  const splits: Split[] = [];
  let ms = 0;
  while (i < bytes.length) {
    const position = bytes[i++];
    if (position > total || splits.length >= 300) return null;
    let shift = 0;
    for (;;) {
      if (i >= bytes.length || shift > 21) return null;
      const byte = bytes[i++];
      ms += (byte & 127) << shift;
      if (byte < 128) break;
      shift += 7;
    }
    if (position === total && i !== bytes.length) return null;
    splits.push({ ms, position });
  }
  if (!ms || splits.at(-1)?.position !== total || Math.abs(ms - seconds * 1000) > 51) return null;
  return { ids, splits, total, finish: ms };
}
