/**
 * Kana matching helpers, ported from KanaFlick.Library/Classes/KanaHelper.cs.
 *
 * The rules are intentionally identical to the mobile app so a score earned on
 * the web is comparable with one earned on iOS or Android:
 *  - hiragana typed against a katakana target is converted automatically,
 *  - mixed spellings such as コピーする keep their hiragana endings,
 *  - only the matching prefix counts toward the live score.
 */

const HIRAGANA_START = 0x3041; // ぁ
const HIRAGANA_END = 0x3096; // ゖ
const HIRAGANA_TO_KATAKANA_OFFSET = 0x60; // ァ - ぁ

const RENDAKU_BASES =
  "カキクケコサシスセソタチツテトハヒフヘホハヒフヘホバビブベボアイウエオヤユヨツウワカケ";
const RENDAKU_MODIFIED =
  "ガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポパピプペポァィゥェォャュョッヴヮヵヶ";

export function convertHiraganaToKatakana(char: string): string {
  if (char.length !== 1) return char;
  const code = char.charCodeAt(0);
  if (code >= HIRAGANA_START && code <= HIRAGANA_END) {
    return String.fromCharCode(code + HIRAGANA_TO_KATAKANA_OFFSET);
  }
  return char;
}

function isKatakanaLike(char: string): boolean {
  const code = char.charCodeAt(0);
  // ァ (0x30A1) through ヺ (0x30FA), plus the prolonged sound mark ー.
  return (code >= 0x30a1 && code <= 0x30fa) || char === "ー";
}

/**
 * Mirrors the target's script: hiragana input is shown as katakana wherever
 * the target uses katakana (or ー). Everything else is left as typed.
 */
export function matchScript(input: string, target: string): string {
  // Compose IME marks before indexing. Restrict compatibility folding to
  // half-width kana so unrelated symbols cannot expand into whole words.
  input = input.replace(/[ｦ-ﾟ]+/g, kana => kana.normalize("NFKC"))
    .replace(/゛/g, "\u3099").replace(/゜/g, "\u309a").normalize("NFC");
  const length = Math.min(input.length, target.length);
  let result = "";
  for (let i = 0; i < length; i++) {
    const typed = input[i];
    result += isKatakanaLike(target[i]) ? convertHiraganaToKatakana(typed) : typed;
  }
  return result + input.slice(length);
}

/** Length of the longest identical prefix shared by input and target. */
export function correctPrefix(input: string, target: string): string {
  let i = 0;
  while (i < input.length && i < target.length && input[i] === target[i]) i++;
  return input.slice(0, i);
}

/**
 * True when the last typed character is a base kana that a following modifier
 * key (dakuten / handakuten / small kana) could turn into the expected kana.
 * The mobile app uses this to keep the last character editable while it waits
 * for a modifier key.
 */
export function characterRequiresRendaku(typed: string, expected: string): boolean {
  const a = convertHiraganaToKatakana(typed);
  const b = convertHiraganaToKatakana(expected);
  for (let i = 0; i < RENDAKU_BASES.length; i++) {
    if (a === RENDAKU_BASES[i] && b === RENDAKU_MODIFIED[i]) return true;
  }
  return a === "ッ" && b === "ヅ";
}

/* -------------------------------------------------------------------------- */
/*  Optional built-in flick pad modifiers                                     */
/* -------------------------------------------------------------------------- */

const DAKUTEN_CYCLE: Record<string, string> = {
  // か row: か → が → か
  か: "が", が: "か",
  き: "ぎ", ぎ: "き",
  く: "ぐ", ぐ: "く",
  け: "げ", げ: "け",
  こ: "ご", ご: "こ",
  // さ row
  さ: "ざ", ざ: "さ",
  し: "じ", じ: "し",
  す: "ず", ず: "す",
  せ: "ぜ", ぜ: "せ",
  そ: "ぞ", ぞ: "そ",
  // た row
  た: "だ", だ: "た",
  ち: "ぢ", ぢ: "ち",
  つ: "づ", づ: "つ",
  て: "で", で: "て",
  と: "ど", ど: "と",
  // は row: は → ば → ぱ → は
  は: "ば", ば: "ぱ", ぱ: "は",
  ひ: "び", び: "ぴ", ぴ: "ひ",
  ふ: "ぶ", ぶ: "ぷ", ぷ: "ふ",
  へ: "べ", べ: "ぺ", ぺ: "へ",
  ほ: "ぼ", ぼ: "ぽ", ぽ: "ほ",
  // う → ゔ
  う: "ゔ", ゔ: "う",
};

const SMALL_CYCLE: Record<string, string> = {
  あ: "ぁ", ぁ: "あ",
  い: "ぃ", ぃ: "い",
  う: "ぅ", ぅ: "う",
  え: "ぇ", ぇ: "え",
  お: "ぉ", ぉ: "お",
  か: "ゕ", ゕ: "か",
  け: "ゖ", ゖ: "け",
  つ: "っ", っ: "つ",
  や: "ゃ", ゃ: "や",
  ゆ: "ゅ", ゅ: "ゆ",
  よ: "ょ", ょ: "よ",
  わ: "ゎ", ゎ: "わ",
};

/** Cycle the final kana through its voiced / semi-voiced forms. */
export function toggleDakuten(char: string): string {
  return DAKUTEN_CYCLE[char] ?? char;
}

/** Toggle the final kana between full-size and small-size forms. */
export function toggleSmall(char: string): string {
  return SMALL_CYCLE[char] ?? char;
}
