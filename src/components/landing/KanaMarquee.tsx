const WORDS = [
  "あ い う え お",
  "ひかり",
  "か き く け こ",
  "そら",
  "さ し す せ そ",
  "ゆめ",
  "た ち つ て と",
  "ねこ",
  "な に ぬ ね の",
  "ラーメン",
  "は ひ ふ へ ほ",
  "ありがとう",
  "ま み む め も",
  "コピーする",
  "や ゆ よ",
  "エネルギー",
  "ら り る れ ろ",
  "わ を ん ー",
  "きょう",
  "ジェットき",
];

function Row() {
  return (
    <div className="flex shrink-0 items-center">
      {WORDS.map((word, index) => (
        <span key={`${word}-${index}`} className="flex shrink-0 items-center">
          <span
            className={`px-5 font-jp text-[1.55rem] font-black leading-none tracking-[0.02em] sm:px-7 sm:text-[1.9rem] ${
              index % 4 === 0 ? "text-gold" : index % 4 === 2 ? "text-cream" : "text-cream/85"
            }`}
          >
            {word}
          </span>
          <span className="size-2 shrink-0 rotate-45 rounded-[3px] bg-flame" aria-hidden />
        </span>
      ))}
    </div>
  );
}

/** Infinite kana ticker separating the hero from the mode breakdown. */
export function KanaMarquee() {
  return (
    <div className="relative overflow-hidden border-y-2 border-ink bg-ink py-4 text-cream" aria-hidden>
      <p className="sr-only">Kana families and practice words from the KanaFlick dictionary scroll across the page.</p>
      <div className="flex w-max animate-marquee">
        <Row />
        <Row />
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-ink to-transparent sm:w-28" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-ink to-transparent sm:w-28" />
    </div>
  );
}
