"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { RefreshCw, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type DevicePlatform = "ios" | "android" | "desktop" | "other";
export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

export const buildVersion = process.env.NEXT_PUBLIC_BUILD_VERSION ?? "local";
type CheckStatus = "idle" | "checking" | "current" | "failed";

interface PwaContextValue {
  checkStatus: CheckStatus;
  checkUpdates: () => Promise<void>;
  /** False until the client has detected platform / install state. */
  ready: boolean;
  isStandalone: boolean;
  platform: DevicePlatform;
  canInstall: boolean;
  install: () => Promise<InstallOutcome>;
  updateReady: boolean;
  applyUpdate: () => void;
  dismissUpdate: () => void;
}

const PwaContext = createContext<PwaContextValue | null>(null);

function detectPlatform(): DevicePlatform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  const isiPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPad|iPhone|iPod/.test(ua) || isiPadOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Windows|Macintosh|Linux|CrOS/.test(ua)) return "desktop";
  return "other";
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return window.matchMedia("(display-mode: standalone)").matches || iosStandalone;
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [platform, setPlatform] = useState<DevicePlatform>("other");
  const [canInstall, setCanInstall] = useState(false);
  const pathname = usePathname();
  const [available, setAvailable] = useState("");
  const [dismissed, setDismissed] = useState("");
  const [checkStatus, setCheckStatus] = useState<CheckStatus>("idle");
  const checking = useRef(false);
  const updateReady = Boolean(available);

  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  const waitingWorker = useRef<ServiceWorker | null>(null);
  const checkUpdates = useCallback(async () => {
    if (checking.current) return;
    checking.current = true;
    setCheckStatus("checking");
    try {
      const response = await fetch("/api/version", { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error();
      const { version } = await response.json();
      if (!version || typeof version !== "string") throw new Error();
      setAvailable(version !== buildVersion ? version : waitingWorker.current ? "worker" : "");
      setCheckStatus("current");
    } catch {
      setCheckStatus("failed");
    } finally {
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    const checkVisible = () => {
      if (!document.hidden) void checkUpdates();
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) checkVisible();
    };
    checkVisible();
    document.addEventListener("visibilitychange", checkVisible);
    window.addEventListener("pageshow", restore);
    window.addEventListener("online", checkVisible);
    const timer = window.setInterval(checkVisible, 15 * 60 * 1000);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkVisible);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("online", checkVisible);
    };
  }, [checkUpdates]);

  useEffect(() => {
    let cancelled = false;
    // Deferred a microtask so hydration sees the same markup as the server.
    queueMicrotask(() => {
      if (cancelled) return;
      setPlatform(detectPlatform());
      setIsStandalone(detectStandalone());
      setReady(true);
    });

    const media = window.matchMedia("(display-mode: standalone)");
    const onDisplayModeChange = () => setIsStandalone(detectStandalone());
    media.addEventListener("change", onDisplayModeChange);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPrompt.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    const onAppInstalled = () => {
      deferredPrompt.current = null;
      setCanInstall(false);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      cancelled = true;
      media.removeEventListener("change", onDisplayModeChange);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  // Register the service worker in production builds only, so `next dev`
  // never serves stale caches while iterating.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const listeners = new AbortController();

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        if (listeners.signal.aborted) return;

        const trackInstalling = (worker: ServiceWorker | null) => {
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              waitingWorker.current = registration.waiting ?? worker;
              setAvailable(current => current || "worker");
            }
          }, { signal: listeners.signal });
        };

        if (registration.waiting && navigator.serviceWorker.controller) {
          waitingWorker.current = registration.waiting;
          setAvailable(current => current || "worker");
        }
        trackInstalling(registration.installing);
        registration.addEventListener("updatefound", () => trackInstalling(registration.installing), { signal: listeners.signal });
      } catch {
        // Registration can fail in private windows or unsupported browsers;
        // the site remains fully functional without offline support.
      }
    };

    void register();
    return () => listeners.abort();
  }, []);

  const install = useCallback(async (): Promise<InstallOutcome> => {
    const prompt = deferredPrompt.current;
    if (!prompt) return "unavailable";
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      deferredPrompt.current = null;
      setCanInstall(false);
      if (choice.outcome === "accepted") setIsStandalone(true);
      return choice.outcome;
    } catch {
      return "unavailable";
    }
  }, []);

  const applyUpdate = useCallback(() => {
    if (!navigator.onLine || document.hidden) return;
    const reload = () => {
      // A sprint may have started while the new worker was activating.
      const play = document.querySelector("[data-play-screen]");
      if (play && play.getAttribute("data-play-screen") !== "ready") return;
      if (!navigator.onLine || document.hidden) return;
      window.location.reload();
    };
    const worker = waitingWorker.current;
    if (!worker || worker.state !== "installed") return reload();
    const finish = () => {
      clearTimeout(timer);
      navigator.serviceWorker.removeEventListener("controllerchange", finish);
      reload();
    };
    const timer = window.setTimeout(finish, 1800);
    navigator.serviceWorker.addEventListener("controllerchange", finish);
    worker.postMessage({ type: "SKIP_WAITING" });
  }, []);

  const dismissUpdate = useCallback(() => setDismissed(available), [available]);

  const value = useMemo<PwaContextValue>(
    () => ({ ready, isStandalone, platform, canInstall, install, checkStatus, checkUpdates, updateReady, applyUpdate, dismissUpdate }),
    [ready, isStandalone, platform, canInstall, install, checkStatus, checkUpdates, updateReady, applyUpdate, dismissUpdate],
  );

  return (
    <PwaContext.Provider value={value}>
      {children}
      {updateReady && pathname !== "/play" && dismissed !== available ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-3 bottom-4 z-[90] mx-auto flex max-w-md items-center gap-3 rounded-2xl border-2 border-ink bg-ink px-4 py-3 text-cream shadow-[6px_6px_0_0_#bb402a] sm:inset-x-auto sm:right-6 sm:mx-0"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold text-ink">
            <RefreshCw className="size-4" aria-hidden />
          </span>
          <p className="min-w-0 flex-1 text-sm leading-snug">
            <span className="font-display font-bold">A fresh version is ready.</span> Refresh to load it.
          </p>
          <button type="button" onClick={applyUpdate} className="rounded-full bg-gold px-3.5 py-2 font-display text-sm font-bold text-ink">
            Refresh
          </button>
          <button type="button" onClick={dismissUpdate} aria-label="Dismiss update notice" className="rounded-full p-1.5 text-cream/70 hover:bg-white/10 hover:text-cream">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ) : null}
    </PwaContext.Provider>
  );
}

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);
  if (!context) throw new Error("usePwa must be used inside <PwaProvider>");
  return context;
}
