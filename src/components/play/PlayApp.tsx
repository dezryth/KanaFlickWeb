"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Settings as SettingsIcon, Volume2, VolumeX } from "lucide-react";
import { canCompete } from "@/lib/fair-play";
import { CaptureInputController } from "@/components/play/captureInput";
import { GameScreen } from "@/components/play/GameScreen";
import { ReadyScreen } from "@/components/play/ReadyScreen";
import { ResultsScreen, type FinishedRun } from "@/components/play/ResultsScreen";
import { buildVersion, usePwa } from "@/components/pwa/PwaProvider";
import { SettingsSheet } from "@/components/play/SettingsSheet";
import { UnrankedResults } from "@/components/play/UnrankedResults";
import type { LeaderboardRow, LeaderboardStatus, RunSyncState, SprintOutcome, UnrankedInfo } from "@/components/play/types";
import { Logo } from "@/components/site/Logo";
import {
  DEFAULT_SETTINGS,
  EMPTY_STATS,
  incrementStats,
  loadNickname,
  loadRecords,
  loadSettings,
  loadStats,
  recordRankedScore,
  saveNickname,
  saveSettings,
  type CpmRecord,
  type RecordStatus,
  type Settings,
  type Stats,
} from "@/lib/storage";
import { finishSprint, getLeaderboard, startSprint } from "@/lib/leaderboard";
import { raceDeck, type Split } from "@/lib/ghost";
import { MAX_NICKNAME_LENGTH, raceRival, parseRival, type Rival } from "@/lib/share";
import { buildDeck, loadWords, type WordEntry } from "@/lib/words";
import { KanaSession, type RunResult } from "@/lib/session";
import { SoundPlayer } from "@/lib/sound";

type Screen = "ready" | "playing" | "submitting" | "results";

interface PlayAppProps {
  rival: Rival | null;
}

interface ActiveRun {
  race: boolean;
  letterKeys: number;
  bulkWords: number;
  splits: Split[];
  ids: number[];
  id: number;
  engine: KanaSession;
  startPromise: Promise<{ token: string | null; unranked: UnrankedInfo | null }>;
  /** Set when this run is no longer eligible for the leaderboard. */
  voided: UnrankedInfo | null;
}

const WORDS_ERROR =
  "We couldn't load the word list. Check your connection and try again — the dictionary ships with the app, so this is usually a brief hiccup.";

const OFFLINE_UNRANKED_MESSAGE = "You're offline, so this run couldn't be ranked.";
const PAUSED_UNRANKED_MESSAGE = "Pausing ends your ranked attempt, so this run is unranked.";

function describeSyncError(error: unknown): string {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "You appear to be offline.";
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  if (typeof error === "string" && error.trim()) return error.trim();
  return "The leaderboard couldn't be reached.";
}

function SyncNotice({ outcome }: { outcome: SprintOutcome }) {
  if (outcome.kind === "race") return null;
  if (outcome.kind === "synced") {
    const { standings } = outcome;
    const local = standings?.country;
    return (
      <div className="site-container relative z-10 pt-3 sm:pt-4">
        <p
          role="status"
          className="flex items-start gap-2 rounded-2xl border-2 border-moss/35 bg-[#e8f1e8] px-4 py-2.5 text-sm font-semibold leading-snug text-ink"
        >
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-moss" aria-hidden />
          <span className="min-w-0 flex-1">
            <span>Score saved to the leaderboard.</span>
            {standings && (
              <span className="mt-2 grid grid-cols-2 gap-3 border-t border-moss/20 pt-2">
                {[{ label: "Global", ...standings.global }, local && {
                  label: new Intl.DisplayNames(["en"], { type: "region" }).of(local.code) ?? local.code, ...local,
                }].map((board, i) => board ? (
                  <span key={board.label} className="flex flex-col">
                    <span>{board.label}</span>
                    <strong className="font-display text-2xl tabular-nums">#{board.rank.toLocaleString()}</strong>
                    <span className="text-xs">Best {board.cpm.toFixed(1)} CPM</span>
                  </span>
                ) : <span key={i}>Country rank unavailable</span>)}
              </span>
            )}
          </span>
        </p>
      </div>
    );
  }

  if (outcome.kind === "unranked") {
    return (
      <div className="site-container relative z-10 pt-3 sm:pt-4">
        <p
          role="status"
          className="flex items-start gap-2 rounded-2xl border-2 border-ink/20 bg-cream px-4 py-2.5 text-sm font-semibold leading-snug text-ink"
        >
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-flame" aria-hidden />
          <span>
            <strong className="font-bold">Unranked sprint.</strong> {outcome.message}
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="site-container relative z-10 pt-3 sm:pt-4">
      <div
        role="alert"
        className="rounded-2xl border-2 border-flame/40 bg-flame/10 px-4 py-3 text-sm leading-snug text-ink"
      >
        <p>
          <strong className="font-bold">Leaderboard sync failed.</strong> {outcome.message} This score was not saved to
          the leaderboard.
        </p>
      </div>
    </div>
  );
}

function SubmittingPanel() {
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-16">
      <div className="sunburst pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-0 opacity-40" aria-hidden />
      <div className="panel relative flex w-full max-w-md flex-col items-center p-8 text-center">
        <span
          className="size-8 animate-spin rounded-full border-4 border-ink/15 border-t-flame"
          aria-hidden
        />
        <h1 className="mt-5 font-display text-[1.8rem] font-extrabold tracking-[-0.03em] text-ink">
          Finishing your sprint…
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">Tallying your kana and saving your result.</p>
      </div>
    </div>
  );
}

export function PlayApp({ rival }: PlayAppProps) {
  const [screen, setScreen] = useState<Screen>("ready");
  const [activeRival, setActiveRival] = useState<Rival | null>(rival);
  const [engine, setEngine] = useState<KanaSession | null>(null);
  const [runKey, setRunKey] = useState(0);

  const [words, setWords] = useState<WordEntry[] | null>(null);
  const [wordsError, setWordsError] = useState<string | null>(null);

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { updateReady, applyUpdate, checkStatus } = usePwa();

  useEffect(() => {
    if (!updateReady || screen !== "ready" || settingsOpen || checkStatus === "failed") return;
    let timer: number;
    const schedule = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (document.hidden || !navigator.onLine || document.activeElement?.matches("input,textarea")) return;
        // Avoid reload loops if a proxy or offline cache returns the old shell.
        try {
          const key = "kanaflick.lastAutoUpdate";
          if (sessionStorage.getItem(key) === buildVersion) return;
          sessionStorage.setItem(key, buildVersion);
        } catch {
          return; // Manual refresh is still available in Settings.
        }
        applyUpdate();
      }, 5000);
    };
    const events = ["pointerdown", "keydown", "input", "focusout", "scroll", "visibilitychange", "online"];
    events.forEach(event => window.addEventListener(event, schedule, true));
    schedule();
    return () => {
      clearTimeout(timer);
      events.forEach(event => window.removeEventListener(event, schedule, true));
    };
  }, [updateReady, screen, settingsOpen, applyUpdate, checkStatus]);

  const [records, setRecords] = useState<CpmRecord[]>([]);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [leaderboardStatus, setLeaderboardStatus] = useState<LeaderboardStatus>("loading");
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [country, setCountry] = useState("");
  const [countries, setCountries] = useState<string[]>([]);
  const [localCountry, setLocalCountry] = useState<string>();
  const [boardVersion, setBoardVersion] = useState(0);
  const [online, setOnline] = useState(true);

  const [nickname, setNickname] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [finishedRun, setFinishedRun] = useState<FinishedRun | null>(null);
  const [sprintOutcome, setSprintOutcome] = useState<SprintOutcome | null>(null);
  const [runSync, setRunSync] = useState<RunSyncState>({ kind: "idle" });

  const [sound] = useState(() => new SoundPlayer());
  const handledEngines = useRef<WeakSet<KanaSession> | null>(null);
  // Keep the next field mounted so Safari can transfer focus without an
  // intervening blur. Each field belongs to exactly one word.
  const [fieldId, setFieldId] = useState(0);
  const fields = useRef(new Map<number, HTMLInputElement>());
  const activeField = useRef(0);
  const capture = useRef<CaptureInputController | null>(null);
  if (capture.current === null) capture.current = new CaptureInputController();
  const activeRunRef = useRef<ActiveRun | null>(null);
  const runIdRef = useRef(0);

  /** Focuses the capture field; pass a value to sync it before focusing. */
  const focusCaptureField = useCallback((syncValue?: string) => {
    const field = fields.current.get(activeField.current);
    if (!field) return;
    if (syncValue !== undefined) {
      field.value = syncValue;
    }
    try {
      field.focus({ preventScroll: true });
      const length = field.value.length;
      field.setSelectionRange(length, length);
    } catch {
      // Some browsers restrict programmatic selection; focus still works.
    }
  }, []);

  const blurCaptureField = useCallback((clear = false) => {
    const field = fields.current.get(activeField.current);
    capture.current?.reset();
    if (!field) return;
    if (clear) field.value = "";
    field.blur();
  }, []);

  /** Called by GameScreen when a word is tapped or a run resumes. */
  const requestCaptureFocus = useCallback(() => {
    if (!engine) return;
    const snapshot = engine.getSnapshot();
    if (snapshot.phase !== "playing") return;
    focusCaptureField(snapshot.rawInput);
  }, [engine, focusCaptureField]);

  /* Initial load: dictionary, local records, settings, nickname. Deferred to a
     microtask so the first client render matches the server. */
  useEffect(() => {
    let alive = true;
    queueMicrotask(() => {
      if (!alive) return;
      loadWords()
        .then((loaded) => {
          if (alive) setWords(loaded);
        })
        .catch(() => {
          if (alive) setWordsError(WORDS_ERROR);
        });

      const loadedSettings = loadSettings();
      setSettings(loadedSettings);
      setRecords(loadRecords());
      setStats(loadStats());
      setNickname(loadNickname());
      sound.setEnabled(loadedSettings.sound);
      handledEngines.current = new WeakSet<KanaSession>();

      // When the service worker serves the cached /play shell offline, server
      // props reflect the precached URL rather than the query string in the
      // address bar. Re-sync the challenge from the real URL.
      const params = new URLSearchParams(window.location.search);
      const urlRival = raceRival(params.get("ghost")) ?? parseRival(params.get("vs"), params.get("name"));
      if (urlRival) setActiveRival(urlRival);
    });

    return () => {
      alive = false;
    };
  }, [sound]);

  useEffect(() => {
    sound.setEnabled(settings.sound);
  }, [settings.sound, sound]);

  const reloadLeaderboard = useCallback(() => {
    setLeaderboardStatus("loading");
    setLeaderboardError(null);
    setBoardVersion((value) => value + 1);
  }, []);

  /* Track connectivity so the lobby and sprint can offer an honest unranked
     fallback instead of pretending a score will sync. */
  useEffect(() => {
    const update = () => {
      setOnline(typeof navigator === "undefined" || navigator.onLine !== false);
    };
    update();
    const onOnline = () => {
      update();
      setLeaderboardStatus("loading");
      setLeaderboardError(null);
      setBoardVersion((value) => value + 1);
    };
    const onOffline = () => update();
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  /* Leaderboard: top scores from the backend. */
  useEffect(() => {
    let alive = true;
    getLeaderboard(country, (codes, local) => {
      if (!alive) return;
      setLocalCountry(local);
      setCountries([...new Set([local, country, ...codes].filter((code): code is string => Boolean(code)))]);
    })
      .then((rows) => {
        if (!alive) return;
        const clean = rows
          .filter((row) => row && typeof row.name === "string" && typeof row.cpm === "number" && Number.isFinite(row.cpm))
          .slice()
          .sort((a, b) => b.cpm - a.cpm);
        setLeaderboard(clean);
        setLeaderboardStatus("ready");
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setLeaderboardError(describeSyncError(error));
        setLeaderboardStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [boardVersion, country]);

  /** A paused sprint must never be submitted to the leaderboard. */
  const forfeitRankForPause = useCallback(() => {
    const run = activeRunRef.current;
    if (!run || run.voided) return;
    const unranked: UnrankedInfo = { reason: "paused", message: run.race ? "Pausing ends the ghost challenge. Restart for a timed race." : PAUSED_UNRANKED_MESSAGE };
    run.voided = unranked;
    setRunSync({ kind: "unranked", ...unranked });
  }, []);

  /* Opening settings mid-run pauses the clock and puts the keyboard away. */
  useEffect(() => {
    if (settingsOpen && engine && engine.getSnapshot().phase === "playing") {
      engine.pause();
      forfeitRankForPause();
      blurCaptureField(false);
    }
  }, [blurCaptureField, engine, forfeitRankForPause, settingsOpen]);

  const retryWords = useCallback(() => {
    setWordsError(null);
    loadWords()
      .then((loaded) => setWords(loaded))
      .catch(() => setWordsError(WORDS_ERROR));
  }, []);

  const startPractice = useCallback(() => {
    if (!words?.length) return;
    const refill = () => buildDeck(words, "practice");
    activeRunRef.current = null;
    sound.unlock();
    setEngine(new KanaSession({ mode: "practice", words: refill(), refill }));
    setRunKey(value => value + 1);
    setRunSync({ kind: "idle" });
    setFinishedRun(null);
    setSprintOutcome(null);
    setScreen("playing");
    window.scrollTo({ top: 0, behavior: "instant" });
    capture.current?.reset();
    focusCaptureField("");
  }, [focusCaptureField, sound, words]);

  const startRun = useCallback(() => {
    if (!canCompete()) return;
    if (!words || words.length === 0) return;

    saveNickname(nickname);
    const persistedName = loadNickname();
    if (!persistedName) {
      setUsernameError("Couldn't save your username on this device. Check browser storage and try again.");
      return;
    }
    setUsernameError(null);
    setNickname(persistedName);

    const ghost = activeRival?.ghost;
    const deck = ghost ? raceDeck(words, ghost) : buildDeck(words, "ranked");
    if (!deck) {
      setUsernameError("This ghost needs a different dictionary. Open a fresh sprint instead.");
      return;
    }
    if (deck.length === 0) return;

    sound.setEnabled(settings.sound);
    sound.unlock();

    const nextEngine = new KanaSession({ words: deck, mode: "ranked" });
    const runId = ++runIdRef.current;
    const offlineNow = !ghost && typeof navigator !== "undefined" && navigator.onLine === false;
    const initialUnranked: UnrankedInfo | null = offlineNow
      ? { reason: "offline", message: OFFLINE_UNRANKED_MESSAGE }
      : null;

    const activeRun: ActiveRun = {
      race: Boolean(ghost),
      letterKeys: 0, bulkWords: 0,
      splits: [],
      ids: ghost?.ids ?? deck.slice(0, 60).map(word => words.indexOf(word)),
      id: runId,
      engine: nextEngine,
      startPromise: Promise.resolve({ token: null, unranked: initialUnranked }),
      voided: initialUnranked,
    };
    activeRunRef.current = activeRun;
    setRunSync(initialUnranked ? { kind: "unranked", ...initialUnranked } : { kind: "pending" });

    if (ghost) setRunSync({ kind: "idle" });
    else if (!initialUnranked) {
      activeRun.startPromise = (async () => {
        try {
          const token = await startSprint(persistedName);
          if (activeRun.voided) return { token: null, unranked: activeRun.voided };
          if (activeRunRef.current === activeRun) setRunSync({ kind: "ranked" });
          return { token, unranked: null };
        } catch (error) {
          const offline = typeof navigator !== "undefined" && navigator.onLine === false;
          const unranked: UnrankedInfo = offline
            ? { reason: "offline", message: OFFLINE_UNRANKED_MESSAGE }
            : {
                reason: "start-failed",
                message: `The leaderboard couldn't start this sprint (${describeSyncError(error)}). This run is unranked.`,
              };
          if (!activeRun.voided) {
            activeRun.voided = unranked;
            if (activeRunRef.current === activeRun) setRunSync({ kind: "unranked", ...unranked });
          }
          return { token: null, unranked: activeRun.voided };
        }
      })();
    }

    setEngine(nextEngine);
    setRunKey((value) => value + 1);
    setFinishedRun(null);
    setSprintOutcome(null);
    setSettingsOpen(false);
    setScreen("playing");
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });

    // Focus synchronously inside the click gesture so iOS/Android open the
    // device keyboard immediately.
    capture.current?.reset();
    const field = fields.current.get(activeField.current);
    if (field) field.value = "";
    focusCaptureField();
  }, [activeRival, focusCaptureField, nickname, settings.sound, sound, words]);

  const handleFinish = useCallback(
    (finishedEngine: KanaSession, result: RunResult) => {
      if (!handledEngines.current) handledEngines.current = new WeakSet<KanaSession>();
      if (handledEngines.current.has(finishedEngine)) return;
      handledEngines.current.add(finishedEngine);

      blurCaptureField(true);
      const now = new Date();
      const run = activeRunRef.current?.engine === finishedEngine ? activeRunRef.current : null;
      activeRunRef.current = null;

      if (result.mode === "practice") {
        if (result.wordsCompleted) incrementStats({ totalPracticeWords: result.wordsCompleted, totalPracticeRuns: 1 });
        setFinishedRun({ result, recordStatus: null, records: [], date: now.toISOString() });
        setScreen("results");
        window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }

      setScreen("submitting");
      setSprintOutcome(null);
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });

      void (async () => {
        const started = run
          ? await run.startPromise
          : {
              token: null,
              unranked: {
                reason: "start-failed",
                message: "The leaderboard couldn't start this sprint. This run is unranked.",
              } satisfies UnrankedInfo,
            };
        const outcome = run?.voided ? { token: null, unranked: run.voided } : started;
        const completedSprint = result.mode === "ranked" && result.rankedComplete;

        const finishedResult = result;
        let recordStatus: RecordStatus | null = null;
        let nextRecords = loadRecords();
        let syncOutcome: SprintOutcome;

        if (completedSprint && run?.race && !outcome.unranked) {
          syncOutcome = { kind: "race" };
        } else if (completedSprint && outcome.token) {
          const cpm = Math.round(result.cpm * 10) / 10;
          try {
            const standings = await finishSprint(outcome.token, cpm, !!run && (run.letterKeys >= 8 || run.bulkWords >= 5));
            syncOutcome = { kind: "synced", standings };
          } catch (error) {
            syncOutcome = { kind: "error", message: describeSyncError(error) };
          }
          const stored = recordRankedScore(result.cpm, now);
          recordStatus = stored.status;
          nextRecords = stored.records;
          incrementStats({ totalRankedWords: result.wordsCompleted, totalRankedRuns: 1 });
        } else if (completedSprint) {
          const unranked = outcome.unranked ?? {
            reason: "start-failed" as const,
            message: "This run wasn't connected to the leaderboard, so it is unranked.",
          };
          syncOutcome = { kind: "unranked", ...unranked };
          if (result.wordsCompleted > 0) {
            incrementStats({ totalPracticeWords: result.wordsCompleted, totalPracticeRuns: 1 });
          }
        } else {
          const unranked = outcome.unranked ?? {
            reason: "early" as const,
            message: "The sprint finished before 60 kana, so it wasn't ranked.",
          };
          syncOutcome = { kind: "unranked", ...unranked };
          if (result.wordsCompleted > 0) {
            incrementStats({ totalPracticeWords: result.wordsCompleted, totalPracticeRuns: 1 });
          }
        }

        setRecords(nextRecords);
        setStats(loadStats());
        const standings = syncOutcome.kind === "synced" ? syncOutcome.standings : undefined;
        setFinishedRun({
          ghost: run && run.splits.length <= 300 && result.elapsedMs >= 50 && result.elapsedMs < 6553500
            ? { ids: run.ids.slice(0, result.wordsCompleted), splits: run.splits, total: result.completedChars, finish: Math.round(result.elapsedMs) }
            : undefined,
          result: finishedResult, recordStatus, records: nextRecords, date: now.toISOString(),
          ranks: standings && {
            global: standings.global.rank,
            country: standings.country && { code: standings.country.code, rank: standings.country.rank },
          },
        });
        setSprintOutcome(syncOutcome);
        if (syncOutcome.kind === "synced") setBoardVersion((value) => value + 1);
        setScreen("results");
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });

        if (completedSprint) sound.finish(result.grade);
        else sound.softFinish();
      })();
    },
    [blurCaptureField, sound],
  );

  const backToMenu = useCallback(() => {
    activeRunRef.current = null;
    blurCaptureField(true);
    setSettingsOpen(false);
    setEngine(null);
    setFinishedRun(null);
    setSprintOutcome(null);
    setRunSync({ kind: "idle" });
    setScreen("ready");
    setRecords(loadRecords());
    setStats(loadStats());
    setBoardVersion((value) => value + 1);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [blurCaptureField]);

  const handleQuit = useCallback(() => {
    activeRunRef.current = null;
    blurCaptureField(true);
    setEngine(null);
    setFinishedRun(null);
    setSprintOutcome(null);
    setRunSync({ kind: "idle" });
    setScreen("ready");
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [blurCaptureField]);

  const updateSettings = useCallback(
    (next: Settings) => {
      setSettings(next);
      saveSettings(next);
      if (next.sound && !settings.sound) sound.unlock();
    },
    [settings.sound, sound],
  );

  const toggleSound = () => {
    const next = { ...settings, sound: !settings.sound };
    updateSettings(next);
    if (next.sound) {
      sound.setEnabled(true);
      sound.unlock();
      sound.key();
    }
    // Give focus back to the capture field so typing can continue at once.
    if (screen === "playing" && engine?.getSnapshot().phase === "playing") {
      focusCaptureField(engine.getSnapshot().rawInput);
    }
  };

  const handleNicknameChange = (value: string) => {
    const next = Array.from(value).slice(0, MAX_NICKNAME_LENGTH).join("");
    setNickname(next);
    setUsernameError(null);
    saveNickname(next);
  };

  const handlePlayAgain = () => {
    startRun();
  };

  const handleTryMode = () => {
    startRun();
  };

  const handleCaptureInput = (event: FormEvent<HTMLInputElement>) => {
    const field = event.currentTarget;
    if (field !== fields.current.get(activeField.current)) {
      field.value = "";
      return;
    }
    if (!engine || screen !== "playing" || !capture.current) {
      field.value = "";
      capture.current?.reset();
      return;
    }
    const before = engine.getSnapshot();
    if (before.mode === "ranked" && /insertFrom(Paste|Drop)/.test((event.nativeEvent as InputEvent).inputType)) {
      field.value = before.rawInput;
      return;
    }
    const signal = capture.current.handleInput(field, engine);
    const after = engine.getSnapshot();
    const run = activeRunRef.current;
    if (run && after.wordsCompleted > before.wordsCompleted && after.correctChars - before.correctChars >= 4) run.bulkWords++;
    if (run && run.splits.length <= 300 && after.correctChars !== before.correctChars) {
      run.splits.push({ ms: Math.round(after.elapsedMs), position: after.correctChars });
    }
    if (after.phase === "playing" && after.wordsCompleted > before.wordsCompleted) {
      // Change the event owner before focus(), which can synchronously commit
      // marked text on the old input. Never send that commit to the new word.
      const next = activeField.current + 1;
      if (fields.current.has(next)) {
        activeField.current = next;
        focusCaptureField("");
        setFieldId(next);
      }
    }
    if (before.phase === "playing") {
      if (signal === "key") sound.key();
      else if (signal === "erase") sound.erase();
    }
  };

  return (
    <div data-play-screen={screen} className="flex min-h-dvh flex-col bg-paper">
      <header className="sticky top-0 z-50 border-b-2 border-ink/10 bg-paper/88 backdrop-blur-xl">
        <div className="site-container flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo size="md" />
            <span className="hidden rounded-full border border-ink/15 bg-cream px-2.5 py-1 font-display text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink/60 sm:inline-flex">
              {screen === "ready" ? "Lobby" : screen === "results" ? "Results" : engine?.getSnapshot().mode === "practice" ? "Practice" : "60-kana sprint"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              href="/"
              className="hidden rounded-full px-3.5 py-2 font-display text-sm font-bold text-ink/65 transition hover:bg-ink/5 hover:text-ink md:inline-flex"
            >
              Home
            </Link>
            <button
              type="button"
              aria-label={settings.sound ? "Mute sound effects" : "Unmute sound effects"}
              aria-pressed={settings.sound}
              title={settings.sound ? "Sound on" : "Sound off"}
              onClick={toggleSound}
              className="grid size-10 place-items-center rounded-full border-2 border-ink/15 bg-cream text-ink transition hover:border-ink"
            >
              {settings.sound ? <Volume2 className="size-[18px]" aria-hidden /> : <VolumeX className="size-[18px]" aria-hidden />}
            </button>
            <button
              type="button"
              aria-label="Open settings"
              title="Settings"
              onClick={() => setSettingsOpen(true)}
              className="grid size-10 place-items-center rounded-full border-2 border-ink/15 bg-cream text-ink transition hover:border-ink"
            >
              <SettingsIcon className="size-[18px]" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="flex flex-1 flex-col">
        {screen === "ready" || !engine ? (
          <ReadyScreen
            wordsLoaded={Boolean(words)}
            wordsError={wordsError}
            onRetryWords={retryWords}
            onStart={startRun}
            onPractice={startPractice}
            rival={activeRival}
            records={records}
            stats={stats}
            username={nickname}
            onUsernameChange={handleNicknameChange}
            usernameError={usernameError}
            online={online}
            region={{ country, countries, localCountry, select: code => {
              setCountry(code);
              setLeaderboardStatus("loading");
            } }}
            leaderboard={leaderboard}
            leaderboardStatus={leaderboardStatus}
            leaderboardError={leaderboardError}
            onRetryLeaderboard={reloadLeaderboard}
          />
        ) : screen === "playing" ? (
          <GameScreen
            key={runKey}
            engine={engine}
            settings={settings}
            rival={activeRival}
            sound={sound}
            settingsOpen={settingsOpen}
            runSync={runSync}
            onPauseRun={forfeitRankForPause}
            onFinish={handleFinish}
            onRestart={engine.getSnapshot().mode === "practice" ? startPractice : startRun}
            onSkip={() => {
              engine.skipPracticeWord();
              capture.current?.reset();
              focusCaptureField("");
            }}
            onQuit={handleQuit}
            onRequestFocus={requestCaptureFocus}
          />
        ) : screen === "submitting" ? (
          <SubmittingPanel />
        ) : finishedRun ? (
          finishedRun.result.mode === "practice" ? (
            <section className="panel mx-auto my-10 w-[90%] max-w-md self-start p-6 text-center">
              <h1 className="font-display text-3xl font-bold">Practice complete</h1>
              <p className="my-5 text-lg">{finishedRun.result.wordsCompleted} words · {finishedRun.result.completedChars} kana</p>
              <button className="btn btn-primary w-full" onClick={startPractice}>Practice again</button>
              <button className="btn btn-ghost mt-2 w-full" onClick={backToMenu}>Back to menu</button>
            </section>
          ) : sprintOutcome?.kind === "unranked" ? (
            <UnrankedResults
              result={finishedRun.result}
              outcome={{ reason: sprintOutcome.reason, message: sprintOutcome.message }}
              rival={activeRival}
              onPlayAgain={handlePlayAgain}
              onBackToMenu={backToMenu}
            />
          ) : (
            <div className="flex flex-1 flex-col">
              {sprintOutcome ? <SyncNotice outcome={sprintOutcome} /> : null}
              <ResultsScreen
                run={finishedRun}
                rival={activeRival}
                nickname={nickname}
                onNicknameChange={handleNicknameChange}
                onPlayAgain={handlePlayAgain}
                onTryMode={handleTryMode}
                onBackToMenu={backToMenu}
              />
            </div>
          )
        ) : null}
      </main>

      {[fieldId, fieldId + 1].map((id) => (
        <input
          key={id}
          ref={(node) => {
            if (node) fields.current.set(id, node);
            else fields.current.delete(id);
          }}
          className="ime-capture fixed bottom-0 left-1/2 h-px w-px -translate-x-1/2 opacity-0"
          style={{ fontSize: 16 }}
          aria-label={id === fieldId ? "Kana input" : undefined}
          aria-hidden={id !== fieldId || undefined}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          inputMode="text"
          enterKeyHint="done"
          tabIndex={-1}
          maxLength={64}
          onCompositionEnd={(event) => {
            if (id === activeField.current) capture.current?.handleCompositionEnd(event.currentTarget);
          }}
          onPaste={event => { if (engine?.getSnapshot().mode === "ranked") event.preventDefault(); }}
          onDrop={event => { if (engine?.getSnapshot().mode === "ranked") event.preventDefault(); }}
          onKeyDown={event => {
            const run = activeRunRef.current;
            if (run && !event.repeat && /^Key[A-Z]$/.test(event.code)) run.letterKeys++;
          }}
          onInput={handleCaptureInput}
        />
      ))}

      <SettingsSheet inLobby={screen === "ready"} open={settingsOpen} settings={settings} onChange={updateSettings} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
