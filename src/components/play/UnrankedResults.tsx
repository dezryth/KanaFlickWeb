"use client";

import { ArrowRight, Info, RotateCcw, Swords } from "lucide-react";
import type { UnrankedInfo } from "@/components/play/types";
import { encourageUser, formatCpm, gradeForSpeed } from "@/lib/ranks";
import type { RunResult } from "@/lib/session";
import type { Rival } from "@/lib/share";

interface UnrankedResultsProps {
  result: RunResult;
  outcome: UnrankedInfo;
  rival: Rival | null;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

function StatTile({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-2xl border border-ink/12 bg-paper/80 px-3 py-3 text-center sm:px-4">
      <div className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-ink/45">{label}</div>
      <div className="mt-1 font-display text-[1.55rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[1.8rem]">
        {value}
        {unit ? <span className="ml-0.5 text-sm font-bold text-ink/50">{unit}</span> : null}
      </div>
    </div>
  );
}

export function UnrankedResults({ result, outcome, rival, onPlayAgain, onBackToMenu }: UnrankedResultsProps) {
  const seconds = result.elapsedMs / 1000;
  const grade = gradeForSpeed(result.cpm).grade;
  const hasTyped = result.correctChars > 0;
  const message = hasTyped
    ? encourageUser(result.cpm)
    : "Nothing typed yet — no rush. The first key starts the clock whenever you're ready.";

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <h1 className="sr-only">Unranked sprint results</h1>
      <div className="sunburst pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,#000,transparent_80%)]" aria-hidden />
      <div className="site-container relative flex w-full max-w-3xl flex-1 flex-col justify-center py-8 sm:py-12">
        <div className="panel relative overflow-hidden p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-cream px-3 py-1.5 font-display text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink">
              Unranked sprint
            </span>
            <span className="text-xs font-semibold text-muted">Not posted to the leaderboard</span>
          </div>

          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border-2 border-ink/20 bg-cream px-4 py-3 text-sm font-semibold leading-snug text-ink"
          >
            <Info className="mt-0.5 size-4 shrink-0 text-flame" aria-hidden />
            <span>{outcome.message}</span>
          </div>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <span
              className="grid size-[6rem] shrink-0 -rotate-3 place-items-center rounded-[26px] border-2 border-ink bg-gold font-display text-[3.6rem] font-extrabold leading-none text-ink shadow-[5px_5px_0_0_#17203a] sm:size-[7rem] sm:text-[4.2rem]"
              aria-hidden
            >
              {grade}
            </span>
            <div className="min-w-0">
              <p className="font-display text-[0.68rem] font-bold uppercase tracking-[0.2em] text-flame">Your pace</p>
              <div className="mt-1.5 flex flex-wrap items-end gap-x-3 gap-y-1">
                <span className="font-display text-[clamp(3.2rem,10vw,4.6rem)] font-extrabold leading-[0.82] tracking-[-0.055em] text-ink">
                  {formatCpm(result.cpm)}
                </span>
                <span className="pb-1.5 font-display text-lg font-extrabold uppercase tracking-[0.1em] text-ink/55">CPM</span>
              </div>
              <p className="mt-2 text-sm font-semibold text-muted">
                {result.completedChars} kana completed · {seconds.toFixed(1)}s active time
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border-l-4 border-flame bg-paper/80 px-4 py-3.5">
            <p className="whitespace-pre-line text-[0.97rem] font-medium leading-relaxed text-ink/80">{message}</p>
          </div>

          {rival ? (
            <div className="mt-4 flex items-start gap-3 rounded-2xl border-2 border-ink bg-ink px-4 py-3.5 text-cream">
              <Swords className="mt-0.5 size-4.5 shrink-0 text-gold" aria-hidden />
              <p className="text-sm leading-relaxed text-cream/80">
                This sprint was unranked, so it doesn&apos;t count against <strong className="font-bold text-cream">{rival.name}</strong>.
              </p>
            </div>
          ) : null}

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <StatTile label="Active time" value={seconds.toFixed(1)} unit="s" />
            <StatTile label="Kana counted" value={String(result.correctChars)} />
            <StatTile label="Words" value={String(result.wordsCompleted)} />
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={onPlayAgain} className="btn btn-primary">
              Run it again
              <RotateCcw className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={onBackToMenu} className="btn btn-ghost">
              Back to menu
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Only finished 60-kana sprints started online, without pausing, are posted to the leaderboard. Nothing from
            this run was saved as a ranked score.
          </p>
        </div>
      </div>
    </div>
  );
}
