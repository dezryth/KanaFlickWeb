import type { ReactNode } from "react";

/**
 * A static map of the Japanese 12-key flick layout, used purely as an
 * illustration on the landing page and the in-game side panel. It is not an
 * input surface: KanaFlick always types through the device's real Japanese
 * keyboard or IME.
 */

interface DiagramKey {
  id: string;
  center: string;
  up?: string;
  left?: string;
  right?: string;
  down?: string;
  kind?: "small" | "dakuten";
}

const KEYS: readonly DiagramKey[] = [
  { id: "a", center: "あ", up: "う", left: "い", right: "え", down: "お" },
  { id: "ka", center: "か", up: "く", left: "き", right: "け", down: "こ" },
  { id: "sa", center: "さ", up: "す", left: "し", right: "せ", down: "そ" },
  { id: "ta", center: "た", up: "つ", left: "ち", right: "て", down: "と" },
  { id: "na", center: "な", up: "ぬ", left: "に", right: "ね", down: "の" },
  { id: "ha", center: "は", up: "ふ", left: "ひ", right: "へ", down: "ほ" },
  { id: "ma", center: "ま", up: "む", left: "み", right: "め", down: "も" },
  { id: "ya", center: "や", up: "ゆ", right: "よ" },
  { id: "ra", center: "ら", up: "る", left: "り", right: "れ", down: "ろ" },
  { id: "small", center: "小", kind: "small" },
  { id: "wa", center: "わ", up: "ん", left: "を", right: "ー" },
  { id: "dakuten", center: "゛", kind: "dakuten" },
];

export function FlickKeycapDiagram({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const keyHeight = compact ? "h-[3.55rem] sm:h-[3.8rem]" : "h-[3.9rem] sm:h-[4.25rem]";
  const centerSize = compact ? "text-[1.4rem] sm:text-[1.5rem]" : "text-[1.55rem] sm:text-[1.7rem]";

  const kanaLegend = (value: string | undefined, align: "left" | "right" | "center") => (
    <span
      className={`flex h-[11px] items-center font-jp text-[10px] font-bold leading-none text-ink/50 ${
        align === "left" ? "w-[15px] justify-start" : align === "right" ? "w-[15px] justify-end" : "justify-center"
      } ${value ? "" : "opacity-0"}`}
    >
      {value ?? "あ"}
    </span>
  );

  const keyContent = (key: DiagramKey): ReactNode => {
    if (key.kind) {
      return (
        <span className="flex flex-col items-center justify-center">
          <span className={`font-jp font-black leading-none text-ink ${compact ? "text-[1.22rem]" : "text-[1.35rem]"}`}>{key.center}</span>
          <span className="mt-1.5 font-sans text-[8px] font-extrabold uppercase tracking-[0.14em] text-ink/45">
            {key.kind === "small" ? "small" : "dakuten"}
          </span>
        </span>
      );
    }
    return (
      <span className="flex h-full w-full flex-col items-center justify-between px-[5px] py-[4px]">
        {kanaLegend(key.up, "center")}
        <span className="flex w-full flex-1 items-center justify-between gap-0.5">
          {kanaLegend(key.left, "left")}
          <span className={`font-jp font-black leading-none text-ink ${centerSize}`}>{key.center}</span>
          {kanaLegend(key.right, "right")}
        </span>
        {kanaLegend(key.down, "center")}
      </span>
    );
  };

  return (
    <div
      role="img"
      aria-label="Map of a Japanese 12-key flick keyboard: あ か さ on the first row, た な は on the second, ま や ら on the third, and 小 わ ゛ on the fourth. Flick up, left, right or down on a key for the other kana in its family."
      className={`select-none ${className}`}
    >
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2" aria-hidden>
        {KEYS.map((key) => (
          <div
            key={key.id}
            className={`relative flex items-center justify-center rounded-[16px] border-2 shadow-[0_3px_0_0_rgba(23,32,58,0.16)] ${keyHeight} ${
              key.kind ? "border-ink/20 bg-paper-deep/70" : "border-ink/25 bg-cream"
            }`}
          >
            {keyContent(key)}
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2" aria-hidden>
        <div className="flex h-9 items-center justify-center gap-2 rounded-xl border-2 border-ink/15 bg-paper-deep/50 font-display text-[0.7rem] font-bold text-ink/60">
          <span className="font-jp text-[0.8rem] font-bold text-ink/75">空白</span>
          space
        </div>
        <div className="flex h-9 items-center justify-center gap-2 rounded-xl border-2 border-ink/15 bg-paper-deep/50 font-display text-[0.7rem] font-bold text-ink/60">
          <span className="font-jp text-[0.8rem] font-bold text-ink/75">もどる</span>
          delete
        </div>
      </div>
    </div>
  );
}
