"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import { canCompete, FAIR_PLAY_KEY } from "@/lib/fair-play";

import {
  ArrowRight,
  ArrowUpRight,
  Gauge,
  Keyboard,
  Medal,
  Play,
  RotateCcw,
  Swords,
  Trophy,
  User,
  WifiOff,
} from "lucide-react";
import type { LeaderboardRow, LeaderboardStatus } from "@/components/play/types";
import { formatCpm, gradeForSpeed, nextGradeForSpeed } from "@/lib/ranks";
import type { Rival } from "@/lib/share";
import type { CpmRecord, Stats } from "@/lib/storage";

const subscribe = () => () => {};
function agreed() {
  try { return localStorage.getItem(FAIR_PLAY_KEY) === "yes"; } catch { return false; }
}
function device() {
  if (canCompete()) return "mobile";
  const url = new URL("/play", location.origin);
  const params = new URLSearchParams(location.search);
  for (const key of ["ghost", "vs", "name"]) {
    const value = params.get(key);
    if (value && value.length < 160) url.searchParams.set(key, value);
  }
  return url.href;
}

interface Region {
  country: string;
  localCountry?: string;
  countries: string[];
  select: (country: string) => void;
}

interface ReadyScreenProps {
  region: Region;
  wordsLoaded: boolean;
  wordsError: string | null;
  onRetryWords: () => void;
  onStart: () => void;
  onPractice: () => void;
  rival: Rival | null;
  records: CpmRecord[];
  stats: Stats;
  username: string;
  onUsernameChange: (value: string) => void;
  usernameError: string | null;
  online: boolean;
  leaderboard: LeaderboardRow[];
  leaderboardStatus: LeaderboardStatus;
  leaderboardError: string | null;
  onRetryLeaderboard: () => void;
}

const PODIUM = ["bg-gold text-ink", "bg-paper-deep text-ink", "bg-[#e7c3aa] text-ink"];

function LeaderboardCard({
  region,
  entries,
  status,
  error,
  onRetry,
}: {
  region: Region;
  entries: LeaderboardRow[];
  status: LeaderboardStatus;
  error: string | null;
  onRetry: () => void;
}) {
  const visible = entries.slice(0, 10);
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  return (
    <section
      className="rounded-[28px] border-2 border-ink bg-cream p-5 shadow-[6px_6px_0_0_#17203a] sm:p-6"
      id="leaderboard" style={{ scrollMarginTop: 84 }} aria-label="Leaderboard"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[1.25rem] font-extrabold tracking-[-0.025em] text-ink">Leaderboard</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-gold px-2.5 py-1 font-display text-[0.62rem] font-bold uppercase tracking-[0.14em] text-ink">
          <span className="size-1.5 rounded-full bg-flame" aria-hidden />
          Top 10
        </span>
      </div>

      <select aria-label="Leaderboard region" value={region.country} onChange={event => region.select(event.target.value)}
        className="mt-3 w-full min-w-0 rounded-xl border-2 border-ink bg-paper px-3 py-2 text-base font-bold">
        <option value="">Global leaderboard</option>
        {region.countries.map(code => (
          <option key={code} value={code}>{names.of(code) ?? code}{code === region.localCountry ? " · Your country" : ""}</option>
        ))}
      </select>
      <p className="mt-2 text-xs leading-relaxed text-muted">Best speed in kana per minute. Country boards show the fastest runs made in each country.</p>
      <p className="mt-3 rounded-xl bg-paper p-3 text-xs leading-relaxed text-ink">
        <strong>Fair play</strong> · Ranked sprints and ghost races use mobile Japanese 10-key flick input only.
        No romaji, physical keyboards, pasting or automation. Keyboard choice is on the honor system.
      </p>
      {status === "loading" ? (
        <div
          role="status"
          className="mt-4 flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/15 bg-paper/60 px-4 py-7 text-sm font-semibold text-muted"
        >
          <span className="size-4 animate-spin rounded-full border-2 border-ink/20 border-t-flame" aria-hidden />
          Loading leaderboard…
        </div>
      ) : status === "error" ? (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-3 rounded-2xl border-2 border-flame/30 bg-flame/10 px-4 py-4 text-sm text-ink sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            <strong className="font-bold">Couldn&apos;t load the leaderboard.</strong> {error ?? "Try again in a moment."}
          </span>
          <button type="button" onClick={onRetry} className="btn btn-outline btn-sm shrink-0">
            <RotateCcw className="size-3.5" aria-hidden />
            Try again
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border-2 border-dashed border-ink/15 bg-paper/60 px-4 py-7 text-center">
          <span className="grid size-11 place-items-center rounded-2xl border-2 border-ink/15 bg-cream text-flame">
            <Trophy className="size-5" aria-hidden />
          </span>
          <p className="mt-3 font-display text-[1.02rem] font-bold text-ink">No scores yet.</p>
          <p className="mt-1 max-w-[17rem] text-sm leading-relaxed text-muted">
            Finish a 60-kana sprint to claim the first spot on the board.
          </p>
        </div>
      ) : (
        <ol className="mt-4 space-y-2">
          {visible.map((entry, index) => {
            const grade = gradeForSpeed(entry.cpm).grade;
            return (
              <li
                key={`${entry.name}-${index}`}
                className="flex items-center gap-3 rounded-2xl border px-3 py-2.5 border-ink/10 bg-paper/60"
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-xl border-2 border-ink font-display text-sm font-extrabold ${
                    PODIUM[index] ?? "bg-cream text-ink"
                  }`}
                >
                  {index + 1}
                </span>
                <span
                  className="hidden size-9 shrink-0 sm:grid place-items-center rounded-full border border-ink/15 bg-cream font-jp text-sm font-black text-ink"
                  aria-hidden
                >
                  {(entry.name || "?").trim().slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-all font-display text-[0.95rem] font-bold text-ink">{entry.name}</span>
                  <span className="block text-[0.7rem] font-medium text-muted">60-kana sprint</span>
                </span>
                <span className="grid h-8 min-w-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-cream px-2 font-display text-xs font-extrabold text-ink">
                  {grade}
                </span>
                <span className="w-[4.3rem] shrink-0 text-right font-display text-[0.98rem] font-extrabold tabular-nums text-ink">
                  {formatCpm(entry.cpm)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function NextMarkCard({ best }: { best: CpmRecord | null }) {
  if (!best) {
    return (
      <section className="relative overflow-hidden rounded-[28px] border-2 border-ink bg-ink p-5 text-cream shadow-[6px_6px_0_0_#ffd28b] sm:p-6" aria-label="Your first target">
        <div
          className="pointer-events-none absolute inset-0 opacity-80"
          style={{
            background: "repeating-conic-gradient(from 0deg at 100% 0%, rgba(255,210,139,0.2) 0deg 8deg, transparent 8deg 16deg)",
            WebkitMaskImage: "radial-gradient(circle at 100% 0%, #000 0%, transparent 60%)",
            maskImage: "radial-gradient(circle at 100% 0%, #000 0%, transparent 60%)",
          }}
          aria-hidden
        />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold">Your first target</p>
            <h2 className="mt-2 font-display text-[1.8rem] font-extrabold leading-none tracking-[-0.035em] text-cream">
              Reach <span className="text-gold">D rank.</span>
            </h2>
            <p className="mt-2.5 max-w-[16rem] text-[0.9rem] leading-relaxed text-cream/65">
              Finish 60 kana in 3 minutes or less to earn your first grade. Then climb from there.
            </p>
          </div>
          <span className="grid size-[4.8rem] shrink-0 -rotate-3 place-items-center rounded-[22px] border-2 border-ink bg-gold font-display text-4xl font-extrabold text-ink shadow-[4px_4px_0_0_#17203a]" aria-hidden>
            D
          </span>
        </div>
        <div className="relative mt-5 flex items-center gap-2 text-sm font-semibold text-cream/75">
          <Gauge className="size-4 text-gold" aria-hidden />
          20 CPM · 3:00 for 60 kana
        </div>
      </section>
    );
  }

  const cpm = best.cpm;
  const current = gradeForSpeed(cpm);
  const next = nextGradeForSpeed(cpm);
  const segment = next ? (cpm - current.minimumCpm) / (next.minimumCpm - current.minimumCpm) : 1;
  const progress = next ? Math.max(0, Math.min(1, segment)) : 1;

  return (
    <section className="relative overflow-hidden rounded-[28px] border-2 border-ink bg-ink p-5 text-cream shadow-[6px_6px_0_0_#ffd28b] sm:p-6" aria-label="Your next rank target">
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background: "repeating-conic-gradient(from 0deg at 100% 0%, rgba(255,210,139,0.2) 0deg 8deg, transparent 8deg 16deg)",
          WebkitMaskImage: "radial-gradient(circle at 100% 0%, #000 0%, transparent 60%)",
          maskImage: "radial-gradient(circle at 100% 0%, #000 0%, transparent 60%)",
        }}
        aria-hidden
      />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="font-display text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold">Your personal best</p>
          <div className="mt-2 flex items-end gap-2.5">
            <span className="font-display text-[2.8rem] font-extrabold leading-[0.85] tracking-[-0.05em] text-cream">{formatCpm(cpm)}</span>
            <span className="pb-1 font-display text-sm font-bold uppercase tracking-[0.14em] text-cream/55">CPM</span>
          </div>
        </div>
        <span className="grid size-[4.4rem] shrink-0 -rotate-3 place-items-center rounded-[20px] border-2 border-ink bg-gold font-display text-[2rem] font-extrabold text-ink shadow-[4px_4px_0_0_#17203a]" aria-hidden>
          {current.grade}
        </span>
      </div>

      <div className="relative mt-5">
        <div className="flex items-center justify-between text-[0.82rem] font-semibold">
          <span className="text-cream/70">{next ? `Next up: ${next.grade} at ${next.minimumCpm} CPM` : "Top of the ladder — you're S rank."}</span>
          {next ? <span className="text-gold">+{Math.max(0, next.minimumCpm - cpm).toFixed(1)} CPM</span> : null}
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full border border-cream/15 bg-cream/10" aria-hidden>
          <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
    </section>
  );
}

export function ReadyScreen({
  wordsLoaded,
  wordsError,
  onRetryWords,
  onStart,
  onPractice,
  rival,
  records,
  stats,
  username,
  onUsernameChange,
  usernameError,
  online,
  leaderboard,
  leaderboardStatus,
  leaderboardError,
  onRetryLeaderboard,
  region,
}: ReadyScreenProps) {
  const hasUsername = username.trim().length > 0;
  const platform = useSyncExternalStore(subscribe, device, () => "");
  const remembered = useSyncExternalStore(subscribe, agreed, () => false);
  const [confirmed, setConfirmed] = useState(false);
  const startDisabled = (!remembered && !confirmed) || !wordsLoaded || Boolean(wordsError) || !hasUsername;

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <div className="sunburst pointer-events-none absolute inset-0 opacity-75" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,#000,transparent_78%)]" aria-hidden />

      <div className="site-container relative w-full max-w-6xl flex-1 py-7 sm:py-10">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] lg:gap-10">
          <div>
            {rival ? (
              <div className="relative mb-7 flex flex-col gap-3 overflow-hidden rounded-[24px] border-2 border-ink bg-ink p-4 text-cream shadow-[5px_5px_0_0_#ffd28b] sm:flex-row sm:items-center sm:gap-4 sm:p-5">
                <div
                  className="pointer-events-none absolute inset-0 opacity-80"
                  style={{
                    background: "repeating-conic-gradient(from 0deg at 100% 0%, rgba(255,210,139,0.18) 0deg 8deg, transparent 8deg 16deg)",
                    WebkitMaskImage: "radial-gradient(circle at 100% 0%, #000 0%, transparent 62%)",
                    maskImage: "radial-gradient(circle at 100% 0%, #000 0%, transparent 62%)",
                  }}
                  aria-hidden
                />
                <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-gold text-ink shadow-[3px_3px_0_0_#17203a]">
                  <Swords className="size-5" aria-hidden />
                </span>
                <div className="relative min-w-0 flex-1">
                  <p className="font-display text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold">Challenge from {rival.name}</p>
                  <p className="mt-1 font-display text-[1.12rem] font-bold leading-snug text-cream">
                    {rival.name} set <span className="text-gold">{formatCpm(rival.cpm)} CPM</span>. {rival.ghost ? `Race their ghost over the same ${rival.ghost.total} kana.` : "Beat it in one 60-kana sprint."}
                  </p>
                </div>
                <span className="relative shrink-0 rounded-full border border-gold/35 bg-gold/10 px-3 py-1.5 font-display text-xs font-bold text-gold">
                  Target: {formatCpm(rival.cpm)}
                </span>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="eyebrow">
                <span className="size-2 rounded-full bg-flame" aria-hidden />
                60-kana sprint
              </span>
              <a href="#leaderboard" className="inline-flex items-center gap-1 text-sm font-bold text-flame underline underline-offset-4">
                <Trophy className="size-4" aria-hidden /> Leaderboard
              </a>
            </div>

            <h1 className="mt-4 font-display text-[clamp(2.75rem,6.2vw,4.7rem)] font-extrabold leading-[0.9] tracking-[-0.055em] text-ink">
              Sixty kana.
              <br />
              One <span className="font-serif text-[1.1em] font-normal italic text-flame">shot.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[1.03rem] leading-relaxed text-ink/75">
              {platform && platform !== "mobile" ? "Compete with a Japanese 10-key flick keyboard on mobile. You can practice and browse the leaderboard here." : rival?.ghost ? <>Your first key starts both clocks. Follow the purple trail to see each kana your rival reached. Ghost races are unranked. <Link href="/play" className="link-underline font-bold">Play a ranked sprint</Link></> : <>Type the kana for each word. The clock starts on your first key, and pausing makes the sprint unranked.
              Finish the word that takes you to 60 kana or more to lock in your score on the leaderboard.</>}
            </p>

            {!online && platform === "mobile" ? (
              <div
                role="status"
                className="mt-5 flex items-start gap-2.5 rounded-2xl border-2 border-ink/20 bg-cream px-4 py-3 text-sm font-semibold leading-snug text-ink"
              >
                <WifiOff className="mt-0.5 size-4 shrink-0 text-flame" aria-hidden />
                <span>You&apos;re offline. You can still run the 60-kana sprint, but it won&apos;t be ranked.</span>
              </div>
            ) : null}

            {platform === "mobile" ? <div className="mt-6 rounded-[24px] border-2 border-ink bg-cream p-4 shadow-[5px_5px_0_0_#17203a] sm:p-5">
              <label htmlFor="player-name" className="font-display text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink/55">
                Username
              </label>
              <div
                className={`mt-2 flex items-center gap-2 rounded-2xl border-2 bg-paper px-3.5 py-2.5 transition ${
                  usernameError
                    ? "border-flame ring-4 ring-flame/15"
                    : "border-ink/15 focus-within:border-ink focus-within:ring-4 focus-within:ring-gold/50"
                }`}
              >
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-gold font-jp text-sm font-black text-ink"
                  aria-hidden
                >
                  {Array.from(username.trim())[0] ?? <User className="size-4" />}
                </span>
                <input
                  id="player-name"
                  type="text"
                  value={username}
                  onChange={(event) => onUsernameChange(event.target.value)}
                  maxLength={18}
                  placeholder="Your name"
                  autoComplete="nickname"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  aria-invalid={Boolean(usernameError)}
                  aria-describedby="player-name-hint"
                  className="min-w-0 flex-1 bg-transparent font-display text-[1.05rem] font-bold text-ink outline-none placeholder:text-ink/35 focus-visible:outline-none"
                />
                <span className="shrink-0 text-[0.68rem] font-semibold tabular-nums text-ink/40">
                  {Array.from(username).length}/18
                </span>
              </div>
              <p id="player-name-hint" className="mt-1.5 text-xs leading-relaxed text-muted">
                {rival?.ghost ? "Your name appears on your shared replay." : "Online scores show your name and tag publicly. Your IP helps place you on a country board. No GPS access needed."}
              </p>
              {usernameError ? (
                <p role="alert" className="mt-2 text-xs font-semibold text-flame">
                  {usernameError}
                </p>
              ) : null}

              {!remembered && (
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-paper p-3 text-sm font-semibold">
                  <input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}
                    className="mt-0.5 size-5 shrink-0 accent-flame" />
                  I’ll use Japanese 10-key flick input only. No romaji, physical keyboard, paste or automation.
                </label>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!canCompete() || (!remembered && !confirmed)) return;
                    try { localStorage.setItem(FAIR_PLAY_KEY, "yes"); } catch { /* Ask next time. */ }
                    onStart();
                  }}
                  disabled={startDisabled}
                  className="btn btn-primary btn-lg w-full min-w-0 max-w-full whitespace-normal max-sm:px-3 max-sm:text-base sm:w-auto"
                >
                  {!wordsLoaded && !wordsError ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-cream/35 border-t-cream" aria-hidden />
                  ) : (
                    <Play className="size-5 fill-current" aria-hidden />
                  )}
                  {wordsError ? "Words failed to load" : !wordsLoaded ? "Loading 8,337 words…" : rival?.ghost ? "Start ghost race" : "Start 60-kana sprint"}
                  {wordsLoaded && !wordsError ? <ArrowRight className="size-5" aria-hidden /> : null}
                </button>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ink/60">
                  <span className="inline-flex items-center gap-1.5">
                    <Keyboard className="size-3.5 text-flame" aria-hidden />
                    Use your Japanese keyboard
                  </span>
                </div>
              </div>

              {wordsLoaded && !wordsError && !hasUsername ? (
                <p className="mt-3 text-xs font-semibold text-ink/60">Enter a username to unlock the sprint.</p>
              ) : null}
            </div> : platform ? (
              <section className="mt-6 flex flex-wrap items-center gap-5 rounded-[24px] border-2 border-ink bg-cream p-5 shadow-[5px_5px_0_0_#17203a]">
                <QRCodeSVG value={platform} size={144} marginSize={4} bgColor="#ffffff" fgColor="#17203a" role="img" aria-label="Scan to play on your phone" />
                <div className="min-w-40 flex-1">
                  <h2 className="font-display text-2xl font-extrabold">Play on your phone</h2>
                  <p className="mt-2 text-sm leading-relaxed">Scan to open {rival ? "this challenge" : "the sprint"} with your Japanese 10-key flick keyboard.</p>
                  <Link href="/install#keyboard" className="link-underline mt-2 inline-block text-sm font-bold text-flame">Set up flick input</Link>
                  {rival && <Link href="/play" className="mt-2 block text-sm font-bold underline">Go to desktop practice</Link>}
                </div>
              </section>
            ) : null}

            {!rival && (
              <div className="mt-5 text-center">
                <button type="button" className="btn btn-outline w-full" disabled={!wordsLoaded} onClick={onPractice}>
                  Practice &amp; Learn
                </button>
                <p className="mt-2 text-sm text-muted">Unlimited words · No username or ranking</p>
              </div>
            )}

            {wordsError ? (
              <div className="mt-4 flex flex-col gap-2 rounded-2xl border-2 border-flame/30 bg-flame/10 p-4 text-sm text-ink sm:flex-row sm:items-center sm:justify-between">
                <span>{wordsError}</span>
                <button type="button" onClick={onRetryWords} className="btn btn-outline btn-sm shrink-0">
                  <RotateCcw className="size-3.5" aria-hidden />
                  Try again
                </button>
              </div>
            ) : null}

            <p className="mt-5 max-w-xl text-[0.82rem] leading-relaxed text-muted">
              {rival?.ghost ? `Time to beat: ${(rival.ghost.finish / 1000).toFixed(3)}s. ` : rival
                ? `${rival.name}'s challenge is scored on your 60-kana sprint CPM. `
                : "CPM counts only correct kana. Typos cost time, never extra points. Your grade uses the unrounded score. "}
              <Link href="/install#keyboard" className="link-underline font-bold text-flame">
                Keyboard setup guide
              </Link>
            </p>
          </div>

          <div className="space-y-4">
            <LeaderboardCard
              region={region}
              entries={leaderboard}
              status={leaderboardStatus}
              error={leaderboardError}
              onRetry={onRetryLeaderboard}
            />
            <NextMarkCard best={records[0] ?? null} />

            {stats.totalRankedRuns > 0 || stats.totalPracticeWords > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ink/12 bg-cream/65 px-4 py-3 text-xs font-semibold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Medal className="size-4 text-flame" aria-hidden />
                  {stats.totalRankedRuns} ranked {stats.totalRankedRuns === 1 ? "run" : "runs"}
                </span>
                <span>{stats.totalRankedWords + stats.totalPracticeWords} words typed all-time</span>
                <Link href="/ranks" className="inline-flex items-center gap-1 font-bold text-flame">
                  Rank ladder
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-ink/12 bg-cream/65 px-4 py-3 text-xs font-semibold text-muted">
                <span>Free to play — no sign-up. Your username, tag and best online score are public. A browser cookie identifies you.</span>
                <Link href="/ranks" className="inline-flex shrink-0 items-center gap-1 font-bold text-flame">
                  Rank ladder
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
