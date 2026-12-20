"use client";

import { SaveCard } from "@/components/share/SaveCard";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  RotateCcw,
  Share2,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";
import { KanaConfetti } from "@/components/play/KanaConfetti";
import { ShareCardArt } from "@/components/share/ShareCardArt";
import { SocialIcon } from "@/components/share/SocialIcons";
import {
  resultImageFilenameForGrade,
  resultImagePath,
  shareNativeResult,
  useCanNativeShare,
  useClientOrigin,
  usePreloadedResultImage,
} from "@/components/share/nativeShare";
import { copyText } from "@/lib/clipboard";
import { buildSocialTargets } from "@/lib/social";
import { encourageUser, formatCpm, gradeForSpeed, nextGradeForSpeed } from "@/lib/ranks";
import type { RunResult, SessionMode } from "@/lib/session";
import { buildShareText, DEFAULT_NICKNAME, encodeShareCode, sanitizeNickname, type Rival, type CardRanks } from "@/lib/share";
import { type CpmRecord, type RecordStatus } from "@/lib/storage";

import type { Ghost } from "@/lib/ghost";

export interface FinishedRun {
  ghost?: Ghost;
  ranks?: CardRanks;
  result: RunResult;
  recordStatus: RecordStatus | null;
  records: CpmRecord[];
  /** ISO timestamp of when the run finished. */
  date: string;
}

interface ResultsScreenProps {
  run: FinishedRun;
  rival: Rival | null;
  nickname: string;
  onNicknameChange: (value: string) => void;
  onPlayAgain: () => void;
  onTryMode: (mode: SessionMode) => void;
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

function Podium({ records }: { records: CpmRecord[] }) {
  if (records.length === 0) return null;
  return (
    <div className="mt-4 rounded-[24px] border-2 border-ink/12 bg-cream/75 p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-bold text-ink">Your top 3</h3>
        <span className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-ink/45">On this device</span>
      </div>
      <ol className="mt-2.5 space-y-1.5">
        {records.slice(0, 3).map((record, index) => (
          <li key={`${record.date}-${record.cpm}`} className="flex items-center gap-2.5 text-sm">
            <span className={`grid size-6 place-items-center rounded-lg border border-ink/20 font-display text-[0.68rem] font-extrabold ${index === 0 ? "bg-gold text-ink" : "bg-paper text-ink/70"}`}>
              {index + 1}
            </span>
            <span className="text-xs font-medium text-muted">
              {new Date(record.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
            <span className="ml-auto rounded-md border border-ink/20 bg-paper px-1.5 py-0.5 font-display text-[0.65rem] font-extrabold text-ink">
              {gradeForSpeed(record.cpm).grade}
            </span>
            <span className="w-[4.4rem] text-right font-display text-sm font-extrabold tabular-nums text-ink">{formatCpm(record.cpm)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function OutcomePanel({
  run,
  rival,
  onTryMode,
  onBackToMenu,
}: {
  run: FinishedRun;
  rival: Rival | null;
  onTryMode: (mode: SessionMode) => void;
  onBackToMenu: () => void;
}) {
  const { result } = run;
  const seconds = result.elapsedMs / 1000;
  const grade = gradeForSpeed(result.cpm).grade;
  const hasTyped = result.correctChars > 0;
  const message = hasTyped
    ? encourageUser(result.cpm)
    : "Nothing typed yet — no rush. The first key starts the clock whenever you're ready.";

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <h1 className="sr-only">Run ended early</h1>
      <div className="sunburst pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,#000,transparent_80%)]" aria-hidden />
      <div className="site-container relative flex w-full max-w-3xl flex-1 flex-col justify-center py-8 sm:py-12">
        <div className="panel relative overflow-hidden p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-ink px-3 py-1.5 font-display text-[0.65rem] font-bold uppercase tracking-[0.16em] text-cream">
              Run ended early
            </span>
            <span className="text-xs font-semibold text-muted">A free 60-kana sprint needs all 60 kana</span>
          </div>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="grid size-[6rem] shrink-0 -rotate-3 place-items-center rounded-[26px] border-2 border-ink bg-gold font-display text-[3.6rem] font-extrabold leading-none text-ink shadow-[5px_5px_0_0_#17203a] sm:size-[7rem] sm:text-[4.2rem]" aria-hidden>
              {grade}
            </span>
            <div className="min-w-0">
              <p className="font-display text-[0.68rem] font-bold uppercase tracking-[0.2em] text-flame">Your pace so far</p>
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
                Finish all 60 kana to make your challenge against <strong className="font-bold text-cream">{rival.name}</strong> ({formatCpm(rival.cpm)} CPM) count.
              </p>
            </div>
          ) : null}

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <StatTile label="Active time" value={seconds.toFixed(1)} unit="s" />
            <StatTile label="Kana counted" value={String(result.correctChars)} />
            <StatTile label="Words" value={String(result.wordsCompleted)} />
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={() => onTryMode("ranked")} className="btn btn-primary">
              Start a free sprint
              <ArrowRight className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={onBackToMenu} className="btn btn-ghost">
              Back to menu
            </button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Nothing was saved from this run. Your free sprint ends automatically when you finish the word that takes you to 60 kana or more.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ResultsScreen({ run, rival, nickname, onPlayAgain, onTryMode, onBackToMenu }: ResultsScreenProps) {
  const { result, records, recordStatus } = run;
  const rankedDone = result.mode === "ranked" && result.rankedComplete;
  const seconds = result.elapsedMs / 1000;

  if (!rankedDone) {
    return <OutcomePanel run={run} rival={rival} onTryMode={onTryMode} onBackToMenu={onBackToMenu} />;
  }

  return <RankedResults run={run} rival={rival} nickname={nickname} onPlayAgain={onPlayAgain} onBackToMenu={onBackToMenu} seconds={seconds} recordStatus={recordStatus} records={records} result={result} />;
}

interface RankedResultsProps {
  run: FinishedRun;
  rival: Rival | null;
  nickname: string;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
  seconds: number;
  recordStatus: RecordStatus | null;
  records: CpmRecord[];
  result: RunResult;
}

function RankedResults({ run, rival, nickname, onPlayAgain, onBackToMenu, seconds, recordStatus, records, result }: RankedResultsProps) {
  // Browser capabilities are read through hydration-safe external-store hooks
  // so the first client render matches the server HTML.
  const origin = useClientOrigin();
  const canNativeShare = useCanNativeShare();
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const displayName = nickname.trim() ? sanitizeNickname(nickname) : DEFAULT_NICKNAME;
  const cpmTenths = Math.round(result.cpm * 10) / 10;
  const secondsTenths = Math.round(seconds * 10) / 10;

  const [shortCode, setShortCode] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishFailed, setPublishFailed] = useState(false);
  const [scoreOnly, setScoreOnly] = useState(false);
  const includeGhost = run.ghost && !scoreOnly;
  const packed = useMemo(
    () =>
      encodeShareCode({
        name: displayName,
        cpm: result.cpm,
        seconds,
        words: result.wordsCompleted,
        kana: result.completedChars,
        ghost: scoreOnly ? undefined : run.ghost,
        ranks: run.ranks,
        date: run.date.slice(0, 10),
      }),
    [displayName, result.completedChars, result.cpm, result.wordsCompleted, run.date, run.ranks, run.ghost, scoreOnly, seconds],
  );

  async function publish() {
    setPublishing(true);
    setPublishFailed(false);
    try {
      const response = await fetch("/api/replays", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packed }), signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error("Replay unavailable");
      const { code } = await response.json();
      if (!/^g-[A-Za-z0-9_-]{12}$/.test(code)) throw new Error("Invalid replay ID");
      setShortCode(code);
    } catch {
      setPublishFailed(true);
    } finally {
      setPublishing(false);
    }
  }
  const code = includeGhost ? shortCode : packed;
  const shareUrl = `${origin || "https://kanaflick.com"}/r/${code}`;
  const imagePath = resultImagePath(code);
  const imageFilename = resultImageFilenameForGrade(result.grade, cpmTenths);
  const shareImage = usePreloadedResultImage(code, imageFilename, canNativeShare);
  const text = buildShareText({ ghost: scoreOnly ? undefined : run.ghost, cpm: cpmTenths, seconds: secondsTenths, grade: result.grade });
  const targets = useMemo(() => buildSocialTargets(shareUrl, text), [shareUrl, text]);

  const flashCopied = () => {
    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2400);
  };

  const copyLink = async () => {
    const ok = await copyText(shareUrl);
    if (ok) flashCopied();
  };

  const primaryShare = async () => {
    if (!canNativeShare) {
      await copyLink();
      return;
    }
    // Keep the gesture active on iOS even on a slow connection.
    const file = shareImage;
    const outcome = await shareNativeResult({
      title: `${result.grade} rank · ${formatCpm(result.cpm)} CPM on KanaFlick`,
      text,
      url: shareUrl,
      file,
    });
    if (outcome === "shared" || outcome === "cancelled") return;
    await copyLink();
  };

  const best = records[0] ?? null;
  const ribbon =
    recordStatus === "first"
      ? { label: "First sprint complete", icon: Check, tone: "bg-ink text-cream border-ink" }
      : recordStatus === "new-top"
      ? { label: "New personal best", icon: Trophy, tone: "bg-ink text-cream border-ink" }
      : recordStatus === "made-board"
        ? { label: "Made your top three", icon: Sparkles, tone: "bg-gold text-ink border-ink" }
        : { label: "Sprint complete", icon: Check, tone: "bg-ink text-cream border-ink" };
  const RibbonIcon = ribbon.icon;

  let rivalVerdict: { tone: "win" | "lose" | "tie"; text: string } | null = null;
  if (rival?.ghost) {
    const gap = rival.ghost.finish - Math.round(result.elapsedMs);
    const margin = (Math.abs(gap) / 1000).toFixed(3);
    rivalVerdict = gap === 0 ? { tone: "tie", text: `Photo finish! You tied ${rival.name}.` }
      : gap > 0 ? { tone: "win", text: `You beat ${rival.name} by ${margin}s!` }
      : { tone: "lose", text: `${rival.name} finished ${margin}s ahead.` };
  } else if (rival) {
    const delta = result.cpm - rival.cpm;
    if (Math.abs(delta) < 0.05) {
      rivalVerdict = { tone: "tie", text: `Dead heat with ${rival.name} — you both average ${formatCpm(rival.cpm)} CPM.` };
    } else if (delta > 0) {
      rivalVerdict = { tone: "win", text: `You beat ${rival.name} by ${formatCpm(delta)} CPM!` };
    } else {
      rivalVerdict = { tone: "lose", text: `So close — ${rival.name} still leads by ${formatCpm(Math.abs(delta))} CPM.` };
    }
  }

  const next = best ? nextGradeForSpeed(best.cpm) : null;

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <h1 className="sr-only">Free sprint results for {displayName}</h1>
      <KanaConfetti count={result.grade === "S" ? 46 : 30} seed={Math.round(result.cpm * 10) + result.completedChars} />
      <div className="sunburst pointer-events-none absolute inset-0 opacity-75" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,#000,transparent_80%)]" aria-hidden />

      <div className="site-container relative w-full max-w-6xl flex-1 py-7 sm:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-[0.93fr_1.07fr] lg:gap-8">
          {/* Result summary */}
          <section className="panel relative overflow-hidden p-5 sm:p-7" aria-labelledby="result-title">
            <span className="pointer-events-none absolute -bottom-20 -left-8 select-none font-jp text-[13rem] font-black leading-none text-ink/[0.035]" aria-hidden>
              {result.grade.replace("+", "")}
            </span>
            <div className="relative flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 font-display text-[0.65rem] font-bold uppercase tracking-[0.16em] ${ribbon.tone}`}>
                <RibbonIcon className="size-3.5" aria-hidden />
                {ribbon.label}
              </span>
              <span className="text-xs font-semibold text-muted">
                {rival?.ghost ? "Ghost race · Unranked" : rankedDoneLabel(recordStatus, best, result.cpm)}
              </span>
            </div>

            <div className="relative mt-5 flex items-center gap-4 sm:gap-5">
              <div className="grid size-[6.4rem] shrink-0 -rotate-3 place-items-center rounded-[28px] border-2 border-ink bg-gold font-display text-[3.9rem] font-extrabold leading-none text-ink shadow-[6px_6px_0_0_#17203a] sm:size-[7.8rem] sm:text-[4.8rem]" aria-label={`Grade ${result.grade}`}>
                {result.grade}
              </div>
              <div className="min-w-0">
                <p className="font-display text-[0.66rem] font-bold uppercase tracking-[0.2em] text-flame" id="result-title">
                  60-kana sprint · Free to play
                </p>
                <div className="mt-1.5 flex flex-wrap items-end gap-x-2.5">
                  <span className="font-display text-[clamp(3rem,9vw,4.4rem)] font-extrabold leading-[0.82] tracking-[-0.055em] text-ink sm:text-[4.4rem]">
                    {formatCpm(result.cpm)}
                  </span>
                  <span className="pb-1.5 font-display text-base font-extrabold uppercase tracking-[0.1em] text-ink/55 sm:text-lg">CPM</span>
                </div>
              </div>
            </div>

            <div className="relative mt-5 rounded-2xl border-l-4 border-flame bg-paper/85 px-4 py-3.5">
              <p className="whitespace-pre-line text-[0.97rem] font-medium leading-relaxed text-ink/80">{encourageUser(result.cpm)}</p>
            </div>

            {rivalVerdict ? (
              <div
                className={`relative mt-4 flex items-start gap-3 rounded-2xl border-2 px-4 py-3.5 ${
                  rivalVerdict.tone === "win"
                    ? "border-ink bg-ink text-cream"
                    : rivalVerdict.tone === "tie"
                      ? "border-ink bg-gold text-ink"
                      : "border-ink bg-paper-deep text-ink"
                }`}
              >
                <Swords className={`mt-0.5 size-[18px] shrink-0 ${rivalVerdict.tone === "win" ? "text-gold" : "text-flame"}`} aria-hidden />
                <p className={`text-[0.95rem] font-semibold leading-snug ${rivalVerdict.tone === "win" ? "text-cream" : "text-ink"}`}>
                  {rivalVerdict.text}
                </p>
              </div>
            ) : null}

            <div className="relative mt-5 grid grid-cols-3 gap-2.5">
              <StatTile label="Active time" value={seconds.toFixed(1)} unit="s" />
              <StatTile label="Kana" value={String(result.completedChars)} />
              <StatTile label="Words" value={String(result.wordsCompleted)} />
            </div>

            {rival?.ghost && run.ghost && <RaceChart you={run.ghost} rival={rival} />}
            {next && best && !rival?.ghost ? (
              <div className="relative mt-4 flex items-center justify-between gap-3 rounded-2xl border border-ink/12 bg-cream/70 px-4 py-3 text-sm">
                <span className="text-muted">
                  Next target: <strong className="font-bold text-ink">{next.grade}</strong> at {next.minimumCpm} CPM
                </span>
                <span className="shrink-0 rounded-full bg-gold/60 px-2.5 py-1 font-display text-xs font-extrabold text-ink">
                  +{Math.max(0, next.minimumCpm - best.cpm).toFixed(1)} CPM
                </span>
              </div>
            ) : null}

            <div className="relative mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button type="button" onClick={onPlayAgain} className="btn btn-primary">
                <RotateCcw className="size-4" aria-hidden />
                {rival?.ghost ? "Race again" : "Run it again"}
              </button>
              <button type="button" onClick={onBackToMenu} className="btn btn-ghost">
                Back to menu
              </button>
            </div>
          </section>

          {/* Share panel */}
          <section aria-labelledby="share-title">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-[0.65rem] font-bold uppercase tracking-[0.2em] text-flame">Share the flex</p>
                <h2 id="share-title" className="mt-0.5 font-display text-[1.7rem] font-extrabold tracking-[-0.03em] text-ink sm:text-[2rem]">
                  Your result card
                </h2>
              </div>
              <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-cream/80 px-2.5 py-1 font-display text-[0.6rem] font-bold uppercase tracking-[0.14em] text-ink/55">
                <span className="size-1.5 rounded-full bg-moss" aria-hidden />
                Live preview
              </span>
            </div>

            <ShareCardArt
              ranks={run.ranks}
              date={run.date.slice(0, 10)}
              name={displayName}
              cpm={result.cpm}
              grade={result.grade}
              seconds={seconds}
              kana={result.completedChars}
              words={result.wordsCompleted}
              className="shadow-[8px_8px_0_0_#17203a]"
            />

            <div className="mt-6 rounded-[26px] border-2 border-ink bg-cream p-4 shadow-[5px_5px_0_0_#17203a] sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-gold font-jp text-sm font-black text-ink" aria-hidden>
                    {Array.from(displayName)[0] ?? "あ"}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-[0.62rem] font-bold uppercase tracking-[0.18em] text-ink/55">Card signed as</p>
                    <p className="truncate font-display text-[1.05rem] font-bold text-ink">{displayName}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-ink/15 bg-paper px-2.5 py-1 text-[0.68rem] font-semibold text-muted">
                  No sign-up
                </span>
              </div>

              {!code ? (
                <div className="mt-4 space-y-3">
                  <button type="button" onClick={publish} disabled={publishing} className="btn btn-primary w-full">
                    <Swords className="size-4" />{publishing ? "Creating link…" : publishFailed ? "Retry ghost link" : "Create ghost link"}
                  </button>
                  {publishFailed && <p role="alert" className="text-sm text-flame">Couldn’t save the replay. Retry or share just the card.</p>}
                  <button type="button" disabled={publishing} onClick={() => setScoreOnly(true)} className="w-full text-sm font-bold underline">Share or save just the card</button>
                </div>
              ) : <>
              {shortCode && <p className="mt-4 break-all text-center font-mono text-sm font-bold text-moss">kanaflick.com/r/{shortCode}</p>}
              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <button type="button" onClick={primaryShare} className="btn btn-primary flex-1">
                  {canNativeShare ? <Share2 className="size-4" aria-hidden /> : copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                  {canNativeShare ? "Share result" : copied ? "Link copied!" : "Copy result link"}
                </button>
                <div className={canNativeShare ? "grid grid-cols-2 gap-2.5 sm:flex" : "grid sm:flex"}>
                  {canNativeShare && <button
                    type="button"
                    onClick={copyLink}
                    aria-label="Copy result link"
                    title="Copy result link"
                    className="inline-flex h-[46px] items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-cream px-4 font-display text-sm font-bold text-ink shadow-[4px_4px_0_0_#17203a] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#17203a]"
                  >
                    {copied ? <Check className="size-4 text-moss" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                    <span className="sm:sr-only">{copied ? "Copied!" : "Copy link"}</span>
                  </button>}
                  <SaveCard file={shareImage}
                    href={imagePath}
                    download={imageFilename}
                    className="inline-flex h-[46px] items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-cream px-4 font-display text-sm font-bold text-ink shadow-[4px_4px_0_0_#17203a] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#17203a]"
                  >
                    <Download className="size-4" aria-hidden />
                    <span className="sm:sr-only">Save image</span>
                  </SaveCard>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="font-display text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ink/45">Or share to</span>
                <div className="flex items-center gap-2">
                  {targets.map((target) => (
                    <a
                      key={target.id}
                      href={target.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={target.label}
                      title={target.label}
                      className="grid size-10 place-items-center rounded-full border-2 border-ink/15 bg-paper text-ink transition hover:-translate-y-0.5 hover:border-ink hover:bg-ink hover:text-cream"
                    >
                      <SocialIcon id={target.id} className="size-[17px]" />
                    </a>
                  ))}
                </div>
              </div>

              {scoreOnly && run.ghost && (
                <button type="button" className="mt-4 text-sm font-bold underline" onClick={() => { setScoreOnly(false); setCopied(false); }}>
                  Create a ghost link instead
                </button>
              )}
              </>}
              <p className="mt-4 rounded-2xl border border-ink/10 bg-paper/70 px-3.5 py-3 text-xs leading-relaxed text-muted">
                {includeGhost ? "A ghost link saves your name, result, words and kana timing. Anyone with the link can race your ghost. Rematches are unranked." : "Friends can challenge your average speed on a fresh sprint."}
              </p>

              <p className="sr-only" role="status" aria-live="polite">
                {copied ? `Result link copied: ${shareUrl}` : ""}
              </p>
            </div>

            <Podium records={records} />
          </section>
        </div>
      </div>
    </div>
  );
}

function rankedDoneLabel(status: RecordStatus | null, best: CpmRecord | null, cpm: number): string {
  if (!best) return "Sprint complete.";
  if (status === "first") return "Your first score sets the pace for your next sprint.";
  if (status === "new-top") return "You beat your previous best.";
  const gap = Number(formatCpm(best.cpm)) - Number(formatCpm(cpm));
  return gap > 0
    ? `${formatCpm(gap)} CPM below your best of ${formatCpm(best.cpm)} CPM on this device.`
    : "You matched your best on this device.";
}

function RaceChart({ you, rival }: { you: Ghost; rival: Rival }) {
  const ghost = rival.ghost;
  if (!ghost) return null;
  const duration = Math.max(you.finish, ghost.finish);
  const trace = (race: Ghost) => "M0 100 " + race.splits.map(({ ms, position }) =>
    `H${(ms * 320 / duration).toFixed(1)} V${(100 - position * 100 / race.total).toFixed(1)}`
  ).join(" ");
  return (
    <figure className="mt-4 rounded-2xl bg-ink p-4 text-cream">
      <figcaption className="flex flex-wrap justify-between gap-2 text-sm font-bold">
        <span className="text-gold">You · {(you.finish / 1000).toFixed(3)}s</span>
        <span className="break-all text-violet-300">{rival.name} · {(ghost.finish / 1000).toFixed(3)}s</span>
      </figcaption>
      <svg viewBox="-2 -3 324 106" className="my-3 w-full" role="img" aria-label="Correct kana over time, gold for you and purple for your rival">
        <path d="M0 0H320 M0 50H320 M0 100H320" stroke="white" opacity=".2" strokeDasharray="4 4" />
        <path d={trace(ghost)} stroke="#c4a5ff" strokeWidth="3" fill="none" />
        <path d={trace(you)} stroke="#ffd28b" strokeWidth="2" fill="none" />
      </svg>
      <div className="flex justify-between text-xs text-cream/75"><span>Start</span><span>{you.total} kana · Finish</span></div>
    </figure>
  );
}
