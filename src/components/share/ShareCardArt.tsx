import { formatCpm } from "@/lib/ranks";

import { cardRankLine, type CardRanks } from "@/lib/share";

interface ShareCardArtProps {
  ranks?: CardRanks;
  date?: string;
  name: string;
  cpm: number;
  grade: string;
  seconds: number;
  kana: number;
  words: number;
  /** Optional short URL label shown in the footer of the card. */
  urlLabel?: string;
  className?: string;
}

/**
 * The visual result card, shared between the in-app preview, the `/r/[code]`
 * page and the landing-page sample. Everything scales with container query
 * units so the same markup looks right from 300 px wide up to a full hero.
 * (The OG image route paints a pixel-identical sibling with Satori.)
 */
export function ShareCardArt({ ranks, date, name, cpm, grade, seconds, kana, words, urlLabel = "kanaflick.com", className = "" }: ShareCardArtProps) {
  return (
    <article
      aria-label={`${name}'s KanaFlick result card: ${grade} rank with ${formatCpm(cpm)} CPM`}
      className={`relative aspect-[1200/630] w-full overflow-hidden rounded-[3.2cqw] border-2 border-ink bg-cream text-ink shadow-[6px_6px_0_0_#17203a] ${className}`}
      style={{ containerType: "inline-size" }}
    >
      {/* Sunburst wash behind everything */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "repeating-conic-gradient(from -6deg at 84% 14%, rgba(255,184,77,0.34) 0deg 7deg, transparent 7deg 14deg)",
          WebkitMaskImage: "radial-gradient(circle at 84% 14%, #000 0%, rgba(0,0,0,0.65) 26%, transparent 72%)",
          maskImage: "radial-gradient(circle at 84% 14%, #000 0%, rgba(0,0,0,0.65) 26%, transparent 72%)",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-[10cqw] -top-[18cqw] size-[42cqw] rounded-full border-[3cqw] border-gold/40"
        aria-hidden
      />
      <div className="relative flex h-full w-full items-stretch">
        {/* Left: story + numbers */}
        <div className="flex min-w-0 flex-[1.62] flex-col justify-between p-[4.6cqw] pr-[3cqw]">
          <div className="flex items-center justify-between gap-[2cqw]">
            <div className="flex items-center gap-[1.3cqw]">
              <span
                className="relative grid size-[5.4cqw] shrink-0 place-items-center rounded-[1.5cqw] border-2 border-ink bg-flame font-jp text-[3cqw] font-black leading-none text-cream"
                aria-hidden
              >
                あ
                <span className="absolute right-[12%] top-[10%] size-[20%] rounded-full bg-gold" />
              </span>
              <span className="font-display text-[3.1cqw] font-extrabold leading-none tracking-[-0.045em]">KanaFlick</span>
            </div>
            <span className="whitespace-nowrap rounded-full border border-ink/15 bg-cream/70 px-[1.7cqw] py-[0.75cqw] font-display text-[1.25cqw] font-bold uppercase tracking-[0.16em] text-ink/75">
              60-kana sprint · Free to play
            </span>
          </div>

          <div className="mt-[1.8cqw]">
            <p className="truncate font-display text-[2.25cqw] font-bold uppercase tracking-[0.16em] text-flame">
              {name} <span className="text-ink/55">hit</span>
            </p>
            <div className="mt-[0.9cqw] flex items-end gap-[1.5cqw]">
              <span className="font-display text-[11.4cqw] font-extrabold leading-[0.8] tracking-[-0.065em] text-ink">
                {formatCpm(cpm)}
              </span>
              <span className="mb-[1.1cqw] flex flex-col">
                <span className="font-display text-[2.5cqw] font-extrabold leading-none tracking-[0.08em] text-ink">CPM</span>
                <span className="mt-[0.6cqw] text-[1.45cqw] font-semibold leading-none text-muted">kana per minute</span>
              </span>
            </div>
          </div>

          <div className="mt-[2cqw]">
            <div className="flex gap-[1.3cqw]">
              {[
                { label: "TIME", value: `${seconds.toFixed(1)}s` },
                { label: "KANA", value: String(kana) },
                { label: "WORDS", value: String(words) },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="flex min-w-[10.5cqw] flex-col rounded-[1.6cqw] border border-ink/12 bg-paper/80 px-[1.5cqw] py-[1cqw]"
                >
                  <span className="text-[1.15cqw] font-bold uppercase tracking-[0.16em] text-ink/50">{stat.label}</span>
                  <span className="mt-[0.2cqw] font-display text-[2.7cqw] font-extrabold leading-none tracking-[-0.03em] text-ink">
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>
            {ranks && date ? (
              <div className="mt-[1.2cqw] leading-tight">
                <p className="font-display text-[2.35cqw] font-extrabold text-flame">{cardRankLine(ranks)}</p>
                <p className="text-[1.65cqw] font-semibold text-ink/75">Leaderboard positions as of {date} UTC</p>
              </div>
            ) : <p className="mt-[1.5cqw] flex items-center gap-[0.8cqw] text-[1.55cqw] font-semibold text-ink/65">
              <span className="font-display font-extrabold text-flame">Think you can flick faster?</span>
              <span className="truncate">→ {urlLabel}</span>
            </p>}
          </div>
        </div>

        {/* Right: rank panel */}
        <div className="relative m-[2.4cqw] ml-0 flex flex-[0.88] items-center justify-center overflow-hidden rounded-[2.7cqw] border-2 border-ink bg-ink text-cream">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "repeating-conic-gradient(from 8deg at 78% 4%, rgba(255,210,139,0.2) 0deg 8deg, transparent 8deg 16deg)",
            }}
            aria-hidden
          />
          <div className="pointer-events-none absolute -right-[7cqw] -top-[10cqw] size-[19cqw] rounded-full bg-gold" aria-hidden />
          <div className="pointer-events-none absolute right-[2cqw] top-[1.6cqw] size-[5.4cqw] rounded-full border-2 border-gold/40" aria-hidden />
          <span
            className="pointer-events-none absolute bottom-[2cqw] left-[2.1cqw] select-none font-jp text-[2cqw] font-bold leading-[1.55] tracking-[0.2em] text-cream/20"
            style={{ writingMode: "vertical-rl" }}
            aria-hidden
          >
            あいうえおかきくけこ
          </span>
          <div className="relative flex flex-col items-center">
            <span className="font-display text-[1.45cqw] font-bold uppercase tracking-[0.36em] text-gold/90">Grade</span>
            <span
              className="mt-[1.2cqw] font-display text-[15.5cqw] font-extrabold leading-[0.82] tracking-[-0.07em] text-gold"
              style={{ textShadow: "0.65cqw 0.65cqw 0 #bb402a" }}
            >
              {grade}
            </span>
            <span className="mt-[2.4cqw] inline-flex items-center gap-[0.8cqw] rounded-full border border-cream/20 px-[1.5cqw] py-[0.7cqw] font-jp text-[1.5cqw] font-bold text-cream/80">
              <span className="size-[0.8cqw] rounded-full bg-flame" aria-hidden />
              かなフリック
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
