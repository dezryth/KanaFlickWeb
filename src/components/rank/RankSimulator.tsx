"use client";

import Link from "next/link";
import { ArrowRight, Gauge } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import {
  calculateCpm,
  formatCpm,
  gradeForSpeed,
  nextGradeForSpeed,
  RANKED_CHARACTER_LIMIT,
  RANK_GRADES,
  rankFraction,
  secondsForRank,
} from "@/lib/ranks";

interface RankSimulatorProps {
  /** Show the "Take the real sprint" button (landing section). */
  showCta?: boolean;
  initialSpeedSlider?: number;
  className?: string;
}

/**
 * Interactive 60-kana pace calculator: drag from 200s (slow) down to 20s
 * (fast) and watch the CPM, grade and next target update. Same grade formulas
 * as the RanksPage in the mobile app.
 */
export function RankSimulator({ showCta = false, initialSpeedSlider = 172, className = "" }: RankSimulatorProps) {
  const [slider, setSlider] = useState(initialSpeedSlider);

  const model = useMemo(() => {
    const seconds = 200 - slider;
    const cpm = calculateCpm(RANKED_CHARACTER_LIMIT, seconds);
    const grade = gradeForSpeed(cpm);
    const next = nextGradeForSpeed(cpm);
    const hint = next
      ? `Hit ${secondsForRank(next).toFixed(1)}s or faster for ${next.grade}.`
      : "S rank! You've reached the top of the ladder.";
    return { seconds, cpm, grade, next, hint };
  }, [slider]);

  const isTop = model.grade.grade === "S";
  const pct = ((slider - 0) / 180) * 100;

  return (
    <div
      className={`relative overflow-hidden rounded-[36px] border-2 border-ink bg-ink p-6 text-cream shadow-[8px_8px_0_0_#ffd28b] sm:p-9 lg:p-12 ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background: "repeating-conic-gradient(from 0deg at 88% 8%, rgba(255,210,139,0.2) 0deg 7deg, transparent 7deg 14deg)",
          WebkitMaskImage: "radial-gradient(circle at 88% 8%, #000 0%, transparent 62%)",
          maskImage: "radial-gradient(circle at 88% 8%, #000 0%, transparent 62%)",
        }}
        aria-hidden
      />
      <div className="pointer-events-none absolute -bottom-28 -left-16 select-none font-jp text-[18rem] font-black leading-none text-cream/[0.035]" aria-hidden>
        級
      </div>

      <div className="relative grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1.5 font-display text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold">
            <Gauge className="size-3.5" aria-hidden />
            Rank simulator
          </span>
          <h2 className="mt-5 font-display text-[clamp(2.3rem,4.8vw,3.9rem)] font-extrabold leading-[0.94] tracking-[-0.045em] text-cream">
            From <span className="font-jp">あ</span> to{" "}
            <span className="font-serif text-[1.1em] font-normal italic text-gold">S rank.</span>
          </h2>
          <p className="mt-4 max-w-lg text-[1.02rem] leading-relaxed text-cream/70">
            Drag the slider to see what a 60-kana sprint feels like at different speeds. Your grade comes from the
            unrounded CPM, so every tenth of a second counts.
          </p>

          <div className="mt-8 rounded-[26px] border border-cream/15 bg-white/[0.05] p-5 sm:p-6" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-cream/50">60 kana in</p>
                <p className="mt-1 font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.04em] text-cream">
                  {model.seconds.toFixed(1)}
                  <span className="ml-1 font-display text-lg font-bold text-cream/55">sec</span>
                </p>
                <p className="mt-2 font-display text-xl font-bold text-gold">
                  {formatCpm(model.cpm)} <span className="text-sm font-semibold uppercase tracking-[0.14em] text-gold/75">CPM</span>
                </p>
              </div>
              <div
                className={`grid size-[6.2rem] -rotate-3 place-items-center rounded-[26px] border-2 border-ink font-display text-[3.4rem] font-extrabold leading-none shadow-[5px_5px_0_0_#17203a] transition-colors ${
                  isTop ? "bg-gold text-ink" : "bg-cream text-ink"
                }`}
                aria-label={`Grade ${model.grade.grade}`}
              >
                {model.grade.grade}
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="rank-speed" className="sr-only">
                60-kana sprint time
              </label>
              <input
                id="rank-speed"
                type="range"
                min={0}
                max={180}
                step={1}
                value={slider}
                onChange={(event) => setSlider(Number(event.target.value))}
                className="range-sun"
                style={{ "--pct": `${pct}%` } as CSSProperties}
                aria-valuetext={`${model.seconds.toFixed(1)} seconds, ${formatCpm(model.cpm)} characters per minute, grade ${model.grade.grade}`}
              />
              <div className="mt-1 flex items-center justify-between text-xs font-bold uppercase tracking-[0.14em] text-cream/45">
                <span>Slower · 200s</span>
                <span>Faster · 20s</span>
              </div>
            </div>

            <p className="mt-4 flex items-start gap-2 text-[0.95rem] font-bold text-gold">
              <span className="mt-[3px] inline-block size-2 shrink-0 rotate-45 rounded-[2px] bg-flame" aria-hidden />
              {model.hint}
            </p>
          </div>

          {showCta ? (
            <div className="mt-7">
              <Link href="/play?mode=ranked" className="btn btn-gold">
                Put it to the test
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          ) : null}
        </div>

        <div className="rounded-[26px] border border-cream/15 bg-white/[0.04] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-cream">The rank ladder</h3>
            <span className="rounded-full border border-cream/15 px-2.5 py-1 font-display text-[0.62rem] font-bold uppercase tracking-[0.16em] text-cream/55">
              Minimum CPM
            </span>
          </div>

          <ol className="mt-5 space-y-2.5">
            {RANK_GRADES.map((rank) => {
              const current = rank.grade === model.grade.grade;
              const top = rank.grade === "S";
              return (
                <li
                  key={rank.grade}
                  className={`grid grid-cols-[3rem_1fr_auto] items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors ${
                    current ? "bg-cream/[0.09] ring-1 ring-gold/45" : ""
                  }`}
                >
                  <span
                    className={`grid h-9 place-items-center rounded-xl border font-display text-[0.95rem] font-extrabold transition-colors ${
                      top
                        ? "border-gold bg-gold text-ink"
                        : current
                          ? "border-gold bg-gold/15 text-gold"
                          : "border-cream/10 bg-cream/[0.05] text-cream/70"
                    }`}
                  >
                    {rank.grade}
                  </span>
                  <span className="relative h-2 overflow-hidden rounded-full bg-cream/10" aria-hidden>
                    <span
                      className={`absolute inset-y-0 left-0 rounded-full ${current ? "bg-gold" : top ? "bg-gold/70" : "bg-cream/35"}`}
                      style={{ width: `${rankFraction(rank) * 100}%` }}
                    />
                  </span>
                  <span className={`font-display text-sm font-bold tabular-nums ${current ? "text-gold" : "text-cream/70"}`}>
                    {rank.minimumCpm}+
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="mt-5 border-t border-cream/10 pt-4 text-sm leading-relaxed text-cream/55">
            Ranked ends when you finish the word that takes you to 60 characters or more. Every kana in that last word
            counts — and typos cost time, never extra points.
          </p>
        </div>
      </div>
    </div>
  );
}
