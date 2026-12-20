"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Clock,
  Gauge,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Swords,
  X,
} from "lucide-react";
import { characterRequiresRendaku } from "@/lib/kana";
import { FlickKeycapDiagram } from "@/components/FlickKeycapDiagram";
import type { RunSyncState } from "@/components/play/types";
import { formatClock, formatCpm } from "@/lib/ranks";
import { KanaSession, type RunResult } from "@/lib/session";
import { positionAt } from "@/lib/ghost";
import type { Rival } from "@/lib/share";
import { haptic, type SoundPlayer } from "@/lib/sound";
import type { Settings } from "@/lib/storage";

interface GameScreenProps {
  engine: KanaSession;
  /** "keyboard" (default) uses the device's own Japanese keyboard/IME. */
  settings: Settings;
  rival: Rival | null;
  sound: SoundPlayer;
  settingsOpen: boolean;
  runSync: RunSyncState;
  /** Called whenever the sprint is paused so rank eligibility can be voided. */
  onPauseRun: () => void;
  onFinish: (engine: KanaSession, result: RunResult) => void;
  onRestart: () => void;
  onQuit: () => void;
  onSkip: () => void;
  /** Focuses the capture field in PlayApp (opens the native keyboard on mobile). */
  onRequestFocus: () => void;
}

function RivalChip({ rival, cpm, elapsedMs }: { rival: Rival; cpm: number; elapsedMs: number }) {
  if (elapsedMs <= 0) {
    return (
      <span className="inline-flex max-w-[62%] items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-2.5 py-1 text-[0.68rem] font-bold text-gold">
        <Swords className="size-3.5 shrink-0" aria-hidden />
        <span className="truncate">Race {rival.name} · {formatCpm(rival.cpm)} CPM</span>
      </span>
    );
  }
  const delta = cpm - rival.cpm;
  const ahead = delta >= 0;
  return (
    <span
      className={`inline-flex max-w-[62%] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-bold ${
        ahead ? "border-moss/60 bg-[#3d6a4f]/25 text-[#bfe4c9]" : "border-flame/50 bg-flame/20 text-[#ffc5b5]"
      }`}
      aria-live="polite"
    >
      <Swords className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">
        {ahead ? "Ahead of" : "Behind"} {rival.name} by {formatCpm(Math.abs(delta))} CPM
      </span>
    </span>
  );
}

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col justify-center px-2 py-2 sm:px-3.5 sm:py-2.5">
      <span className="text-[0.56rem] font-bold uppercase tracking-[0.16em] text-ink/45 sm:text-[0.62rem]">{label}</span>
      <span className={`mt-0.5 truncate font-display text-[1.06rem] font-extrabold leading-tight tracking-[-0.02em] tabular-nums sm:text-[1.38rem] ${accent ? "text-flame" : "text-ink"}`}>
        {value}
      </span>
    </div>
  );
}

export function GameScreen({
  engine,
  settings,
  rival,
  sound,
  settingsOpen,
  runSync,
  onPauseRun,
  onFinish,
  onRestart,
  onQuit,
  onSkip,
  onRequestFocus,
}: GameScreenProps) {
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  const practice = snapshot.mode === "practice";
  const ghost = rival?.ghost;
  const rivalPosition = ghost && (snapshot.timerRunning || snapshot.elapsedMs > 0)
    ? positionAt(ghost.splits, snapshot.elapsedMs) : 0;
  const lead = snapshot.correctChars - rivalPosition;
  const ghostWord = ghost ? engine.wordAtPosition(rivalPosition) : null;
  const [wordFlash, setWordFlash] = useState(false);
  const handledFinish = useRef(false);
  const previousWords = useRef(snapshot.wordsCompleted);

  /* Refresh ghost markers more frequently only while the stopwatch is actually running. */
  useEffect(() => {
    if (snapshot.phase !== "playing" || !snapshot.timerRunning) return;
    const id = window.setInterval(() => engine.tick(), ghost ? 33 : 100);
    return () => window.clearInterval(id);
  }, [engine, ghost, snapshot.phase, snapshot.timerRunning]);

  /* Notify the parent exactly once when the run finishes. */
  useEffect(() => {
    if (snapshot.phase !== "finished" || handledFinish.current) return;
    const result = engine.getResult();
    if (result) {
      handledFinish.current = true;
      onFinish(engine, result);
    }
  }, [engine, onFinish, snapshot.phase]);

  /* Auto-pause when the tab is hidden, and let Escape toggle pause. */
  useEffect(() => {
    const pauseRun = () => {
      if (engine.getSnapshot().phase !== "playing") return;
      engine.pause();
      onPauseRun();
    };
    const onVisibility = () => {
      if (document.hidden) pauseRun();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || settingsOpen) return;
      const phase = engine.getSnapshot().phase;
      if (phase === "playing") {
        event.preventDefault();
        pauseRun();
      } else if (phase === "paused") {
        event.preventDefault();
        engine.resume();
        onRequestFocus();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [engine, onPauseRun, onRequestFocus, settingsOpen]);

  /* Word-complete chime, haptic and a brief glow on the word card. */
  useEffect(() => {
    if (snapshot.wordsCompleted > previousWords.current) {
      sound.word();
      if (settings.haptics) haptic(14);
      previousWords.current = snapshot.wordsCompleted;
      // Deferred a tick so the effect only synchronises with external systems
      // before React re-renders with the card glow.
      const start = window.setTimeout(() => setWordFlash(true), 0);
      const end = window.setTimeout(() => setWordFlash(false), 420);
      return () => {
        window.clearTimeout(start);
        window.clearTimeout(end);
      };
    }
    previousWords.current = snapshot.wordsCompleted;
  }, [settings.haptics, snapshot.wordsCompleted, sound]);

  const resumeRun = () => {
    engine.resume();
    onRequestFocus();
  };

  const word = snapshot.currentWord;
  if (!word) return null;

  const target = word.spelling;
  const hasKanji = Boolean(word.word);
  const prefixLength = snapshot.prefixLength;
  const typedLength = snapshot.convertedInput.length;
  const isPaused = snapshot.phase === "paused";
  const targetChars = Array.from(target);
  // Only the last typed kana can still be modified by the keyboard.
  const typed = snapshot.convertedInput[prefixLength];
  const expected = targetChars[prefixLength];
  const almost = !isPaused && typedLength === prefixLength + 1 && Boolean(expected)
    && characterRequiresRendaku(typed, expected);
  const twoTaps = almost && /[はひふへほハヒフヘホ]/.test(typed) && /[ぱぴぷぺぽパピプペポ]/.test(expected);
  const modifierHint = /[ぁぃぅぇぉゃゅょっゎゕゖァィゥェォャュョッヮヵヶ]/.test(expected)
    ? "Tap 小 once"
    : twoTaps ? "Tap ゛゜ twice" : "Tap ゛゜ once";
  const modifierColor = twoTaps ? "bg-cyan-500" : "bg-cyan-300";

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <h1 className="sr-only">{practice ? "Practice in progress" : "60-kana sprint in progress"}</h1>
      <div className="sunburst pointer-events-none absolute inset-0 opacity-55" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,#000,transparent_70%)]" aria-hidden />

      <div className="game-shell site-container relative flex w-full max-w-5xl flex-1 flex-col py-3 sm:py-6 lg:justify-center">
        <div className="grid flex-1 gap-3.5 lg:flex-none lg:grid-cols-[minmax(0,1fr)_322px] lg:items-stretch lg:gap-6">
          {/* Left: HUD + word stage */}
          <div className="flex min-w-0 flex-col gap-3.5">
            <div className="flex items-stretch overflow-hidden rounded-[22px] border-2 border-ink bg-cream shadow-[4px_4px_0_0_#17203a]">
              {practice ? <>
                <Metric label="Words" value={String(snapshot.wordsCompleted)} />
                <Metric label="Kana" value={String(snapshot.correctChars)} />
                <button type="button" onClick={onSkip} className="px-3 font-bold text-flame">Skip</button>
                <button type="button" onClick={() => engine.end()} className="px-3 font-bold">End</button>
              </> : <>
              <Metric label="Time" value={formatClock(snapshot.elapsedMs)} />
              <div className="w-[2px] shrink-0 bg-ink/10" aria-hidden />
              <Metric label="CPM" value={formatCpm(snapshot.cpm)} />
              <div className="w-[2px] shrink-0 bg-ink/10" aria-hidden />
              <Metric label="Grade" value={snapshot.grade} accent />
              <div className="w-[2px] shrink-0 bg-ink/10" aria-hidden />
              <Metric
                label="Kana"
                value={`${Math.min(snapshot.correctChars, ghost?.total ?? snapshot.limit)}/${ghost?.total ?? snapshot.limit}`}
              />
              </>}
              <div className="flex shrink-0 items-center border-l-2 border-ink/10 px-2 sm:px-3">
                <button
                  type="button"
                  onClick={() => {
                    if (engine.getSnapshot().phase !== "playing") return;
                    engine.pause();
                    onPauseRun();
                  }}
                  aria-label="Pause run"
                  className="grid size-10 place-items-center rounded-2xl border-2 border-ink bg-gold text-ink shadow-[3px_3px_0_0_#17203a] transition hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none sm:size-11"
                >
                  <Pause className="size-4.5 fill-current" aria-hidden />
                </button>
              </div>
            </div>

            <section
              aria-label={`Type the kana: ${target}`}
              data-word-counter={snapshot.wordsCompleted}
              onClick={() => {
                onRequestFocus();
              }}
              className={`game-word-card relative flex min-h-[190px] flex-1 flex-col overflow-hidden rounded-[30px] border-2 border-ink bg-ink p-4 text-cream shadow-[7px_7px_0_0_#17203a] transition-[box-shadow,transform] duration-200 sm:min-h-[280px] sm:p-6 ${
                wordFlash ? "ring-4 ring-gold/70" : ""
              }`}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-80"
                style={{
                  background: "repeating-conic-gradient(from 0deg at 100% 0%, rgba(255,210,139,0.14) 0deg 7deg, transparent 7deg 14deg)",
                  WebkitMaskImage: "radial-gradient(circle at 100% 0%, #000 0%, transparent 58%)",
                  maskImage: "radial-gradient(circle at 100% 0%, #000 0%, transparent 58%)",
                }}
                aria-hidden
              />
              <div className="pointer-events-none absolute -bottom-16 -left-8 select-none font-jp text-[12rem] font-black leading-none text-cream/[0.035]" aria-hidden>
                あ
              </div>

              <div className="absolute inset-x-0 top-0 h-1.5 bg-cream/10" aria-hidden>
                <div
                  className="h-full rounded-r-full bg-gold transition-[width] duration-200 ease-out"
                  style={{ width: `${ghost ? snapshot.correctChars / ghost.total * 100 : snapshot.progress * 100}%` }}
                />
              </div>

              {ghost && (
                <div className="absolute inset-x-0 top-1.5 h-1 bg-cream/10" aria-hidden>
                  <div className="h-full rounded-r-full bg-violet-300" style={{ width: `${100 * rivalPosition / ghost.total}%` }} />
                </div>
              )}
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  {ghost ? (
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 text-xs font-bold tabular-nums text-violet-200">Ghost {rivalPosition}/{ghost.total}</span>
                      {ghostWord && (
                        <span className="truncate font-jp text-sm font-bold text-cream/55" aria-label="Ghost word">
                          <span className="text-violet-300">{ghostWord.spelling.slice(0, ghostWord.offset)}</span>
                          {ghostWord.spelling.slice(ghostWord.offset)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="truncate font-display text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold">
                      {practice ? "Practice & Learn" : `60-kana sprint · word ${snapshot.wordsCompleted + 1}`}
                    </span>
                  )}
                </div>
                {almost ? (
                  <span role="status" className={`inline-flex shrink-0 items-center gap-2 rounded-full px-2.5 py-1 text-xs font-bold text-ink ${modifierColor}`}>
                    <span className="font-jp">{typed} → {expected}</span>
                    {modifierHint}
                  </span>
                ) : practice ? <span className="text-xs font-bold text-cream/70">At your pace</span> : ghost ? (
                  <span data-ghost-position={rivalPosition} className="shrink-0 rounded-full bg-violet-300/15 px-3 py-1 text-xs font-bold text-violet-200">
                    {rivalPosition === ghost.total ? "Ghost finished" : lead ? `${Math.abs(lead)} kana ${lead > 0 ? "ahead" : "behind"}` : "Neck and neck"}
                  </span>
                ) : rival ? (
                  <RivalChip rival={rival} cpm={snapshot.cpm} elapsedMs={snapshot.elapsedMs} />
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-cream/15 px-2.5 py-1 text-[0.68rem] font-bold text-cream/55">
                    <Clock className="size-3.5" aria-hidden />
                    {snapshot.elapsedMs > 0 ? "Clock running" : "Starts on first key"}
                  </span>
                )}
              </div>

              <div className="game-word-content relative flex flex-1 flex-col items-center justify-center py-3 text-center sm:py-5">
                {hasKanji ? (
                  <div
                    key={`kanji-${word.word}-${snapshot.wordsCompleted}`}
                    className="animate-word-pop max-w-full break-all font-jp text-[clamp(2.4rem,7vw,4.6rem)] font-black leading-[1.08] tracking-[0.02em] text-cream"
                  >
                    {word.word}
                  </div>
                ) : null}

                <div
                  key={`kana-${target}-${snapshot.wordsCompleted}`}
                  className={`flex max-w-[21rem] flex-wrap items-center justify-center gap-1.5 sm:max-w-[26rem] sm:gap-2 ${hasKanji ? "mt-3.5" : "animate-word-pop"}`}
                >
                  {targetChars.map((char, index) => {
                    const done = index < prefixLength;
                    const close = almost && index === prefixLength;
                    const wrong = !done && !close && index < typedLength;
                    const shown = char;
                    const cursor = !done && !close && !wrong && index === prefixLength && snapshot.phase === "playing";
                    const sizeClass = hasKanji
                      ? "size-[clamp(2.35rem,7.2vw,3.4rem)] rounded-[15px] text-[clamp(1.4rem,4vw,2rem)]"
                      : "size-[clamp(2.6rem,9.6vw,4.8rem)] rounded-[18px] text-[clamp(1.6rem,4.9vw,2.85rem)] sm:rounded-[22px]";
                    return (
                      <span
                        key={`${index}-${done ? "d" : wrong ? `w-${shown}` : cursor ? "c" : "p"}-${snapshot.wordsCompleted}`}
                        style={ghost && snapshot.completedChars + index < rivalPosition
                          ? { boxShadow: "0 4px 0 #c4a5ff" } : undefined}
                        data-kana-cell
                        data-state={done ? "done" : close ? "almost" : wrong ? "wrong" : "pending"}
                        className={`grid shrink-0 place-items-center border-2 font-jp font-black leading-none transition-colors duration-150 ${sizeClass} ${
                          done
                            ? "animate-cell-pop border-gold bg-gold text-ink shadow-[0_3px_0_0_rgba(0,0,0,0.4)]"
                            : close
                              ? `border-cyan-100 text-ink ${modifierColor}`
                            : wrong
                              ? "animate-wiggle border-flame bg-flame text-cream"
                              : cursor
                                ? "animate-cursor border-gold bg-cream/[0.06] text-cream"
                                : "border-cream/15 bg-cream/[0.04] text-cream/80"
                        }`}
                      >
                        {shown === " " ? <span className="font-sans text-[0.6em] opacity-60">␣</span> : shown}
                      </span>
                    );
                  })}
                </div>

                {settings.showDefinitions && word.definition ? (
                  <p className="game-definition mt-3 line-clamp-2 max-w-md break-words text-[0.9rem] leading-snug text-cream/85 sm:mt-4 sm:text-[0.95rem]" title={word.definition}>
                    {word.definition}
                  </p>
                ) : null}
              </div>

              <div className="game-word-footer relative flex items-center justify-between gap-3 border-t border-cream/10 pt-3">
                <span className="inline-flex items-center gap-1.5 truncate font-display text-[0.62rem] font-bold uppercase tracking-[0.16em] text-cream/45">
                  <Gauge className="size-3.5 shrink-0" aria-hidden />
                  {snapshot.completedChars}{!practice && ` / ${ghost?.total ?? snapshot.limit}`} kana banked
                </span>
                <span className="shrink-0 truncate text-xs text-cream/45">
                  Next: <span className="font-jp font-bold text-cream/75">{snapshot.nextWord?.spelling ?? "—"}</span>
                </span>
              </div>
            </section>

            {runSync.kind === "unranked" ? (
              <p
                role="status"
                className="flex items-start gap-2 rounded-2xl border-2 border-flame/30 bg-flame/10 px-3.5 py-2.5 text-xs font-semibold leading-snug text-ink"
              >
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-flame" aria-hidden />
                <span>
                  <strong className="font-bold">Unranked sprint.</strong> {runSync.message}
                </span>
              </p>
            ) : null}

          </div>

            <aside className="hidden min-w-0 flex-col rounded-[30px] border-2 border-ink bg-cream p-4 shadow-[7px_7px_0_0_#17203a] lg:flex">
              <div className="flex items-center justify-between gap-2">
                <span className="pl-1 font-display text-[0.62rem] font-bold uppercase tracking-[0.18em] text-ink/50">Input</span>
              </div>
              <div className="mt-3.5 flex items-start gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-gold text-ink shadow-[2px_2px_0_0_#17203a]">
                  <Keyboard className="size-4.5" aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-[1.06rem] font-extrabold leading-tight tracking-[-0.02em] text-ink">
                    Your keyboard does the typing.
                  </h2>
                  <p className="mt-1 text-[0.8rem] leading-relaxed text-muted">
                    Use your phone&apos;s Japanese flick keyboard or your computer&apos;s IME. Hiragana is matched to
                    katakana targets automatically.
                  </p>
                </div>
              </div>
              <div className="mt-4 rounded-[20px] border-2 border-ink/10 bg-paper/70 p-3">
                <div className="mb-2.5 flex items-center justify-between font-display text-[0.6rem] font-bold uppercase tracking-[0.16em] text-ink/45">
                  <span>Flick layout map</span>
                  <span>for reference</span>
                </div>
                <FlickKeycapDiagram compact />
              </div>
            </aside>
        </div>
      </div>

      {/* Pause overlay */}
      {isPaused ? (
        <div className="fixed inset-0 z-[72] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <div className="absolute inset-0 bg-ink/70 backdrop-blur-md" aria-hidden />
          <div className="animate-word-pop relative w-full max-w-md rounded-[30px] border-2 border-ink bg-cream p-6 text-center shadow-[8px_8px_0_0_#17203a] sm:p-8">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl border-2 border-ink bg-gold text-ink shadow-[3px_3px_0_0_#17203a]">
              <Pause className="size-6 fill-current" aria-hidden />
            </span>
            <p className="mt-4 font-display text-[0.65rem] font-bold uppercase tracking-[0.2em] text-flame">Run paused</p>
            <h2 id="pause-title" className="mt-1.5 font-display text-[2.2rem] font-extrabold leading-none tracking-[-0.04em] text-ink">
              Take a <span className="font-serif text-[1.12em] font-normal italic text-flame">breath.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xs text-[0.93rem] leading-relaxed text-muted">
              {practice ? "Resume whenever you like or finish to see your totals." : ghost ? "Both clocks are stopped. Resume to finish without a race result, or restart to race again."
                : "The clock is stopped. Pausing ends your ranked attempt, so paused sprints are unranked. Resume to keep typing."}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-ink/12 bg-paper/80 p-3">
              <div>
                <div className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink/45">Time</div>
                <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-ink">{formatClock(snapshot.elapsedMs)}</div>
              </div>
              <div>
                <div className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink/45">CPM</div>
                <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-ink">{formatCpm(snapshot.cpm)}</div>
              </div>
              <div>
                <div className="text-[0.58rem] font-bold uppercase tracking-[0.14em] text-ink/45">Banked</div>
                <div className="mt-1 font-display text-xl font-extrabold tabular-nums text-ink">
                  {snapshot.completedChars}
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <button type="button" onClick={resumeRun} className="btn btn-primary w-full" autoFocus>
                <Play className="size-4 fill-current" aria-hidden />
                Resume run
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={onRestart} className="btn btn-outline btn-sm w-full">
                  <RotateCcw className="size-4" aria-hidden />
                  Restart
                </button>
                <button type="button" onClick={practice ? () => engine.end() : onQuit} className="btn btn-outline btn-sm w-full text-flame">
                  <X className="size-4" aria-hidden />
                  {practice ? "End practice" : "Quit run"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
