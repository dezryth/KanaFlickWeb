"use client";

import { buildVersion, usePwa } from "@/components/pwa/PwaProvider";
import Link from "next/link";
import { useEffect } from "react";
import { ArrowUpRight, BookOpen, Keyboard, RotateCcw, Volume2, Vibrate, X } from "lucide-react";
import type { Settings } from "@/lib/storage";

interface SettingsSheetProps {
  inLobby: boolean;
  open: boolean;
  settings: Settings;
  onChange: (next: Settings) => void;
  onClose: () => void;
}

export function SettingsSheet({ inLobby, open, settings, onChange, onClose }: SettingsSheetProps) {
  const { checkUpdates, checkStatus, updateReady, applyUpdate } = usePwa();
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });

  return (
    <div className="fixed inset-0 z-[86] flex items-end justify-center p-0 sm:items-center sm:p-5" role="presentation">
      <button
        type="button"
        aria-label="Close settings"
        className="absolute inset-0 cursor-default bg-ink/65 backdrop-blur-sm"
        onClick={onClose}
        tabIndex={-1}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="animate-word-pop relative max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-[30px] border-2 border-ink bg-cream p-5 shadow-[8px_8px_0_0_#17203a] sm:rounded-[30px] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-[0.65rem] font-bold uppercase tracking-[0.2em] text-flame">Make it yours</p>
            <h2 id="settings-title" className="mt-1 font-display text-[1.7rem] font-extrabold tracking-[-0.03em] text-ink">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="grid size-9 place-items-center rounded-full border-2 border-ink/15 bg-paper text-ink transition hover:border-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="mt-5 space-y-1.5">
          <SwitchRow
            icon={<BookOpen className="size-[18px]" aria-hidden />}
            label="Word definitions"
            description="Show the English meaning below each word."
            checked={settings.showDefinitions}
            onChange={(value) => set("showDefinitions", value)}
          />
          <SwitchRow
            icon={<Volume2 className="size-[18px]" aria-hidden />}
            label="Sound effects"
            description="Soft key ticks, word chimes and a finish fanfare."
            checked={settings.sound}
            onChange={(value) => set("sound", value)}
          />
          <SwitchRow
            icon={<Vibrate className="size-[18px]" aria-hidden />}
            label="Haptic buzz"
            description="A tiny vibration on supported Android devices."
            checked={settings.haptics}
            onChange={(value) => set("haptics", value)}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Link
            href="/install#keyboard"
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-ink/15 bg-paper px-3 py-2.5 font-display text-[0.82rem] font-bold text-ink transition hover:border-ink"
          >
            <Keyboard className="size-4 text-flame" aria-hidden />
            Keyboard guide
          </Link>
          <Link
            href="/ranks"
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-ink/15 bg-paper px-3 py-2.5 font-display text-[0.82rem] font-bold text-ink transition hover:border-ink"
          >
            <RotateCcw className="size-4 text-flame" aria-hidden />
            How ranks work
            <ArrowUpRight className="size-3.5 text-ink/40" aria-hidden />
          </Link>
        </div>

        <div className="mt-4 rounded-2xl border border-ink/15 bg-paper p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-muted">Version {buildVersion.slice(0, 8)}</span>
            <button
              type="button"
              disabled={checkStatus === "checking"}
              className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
              onClick={() => updateReady && inLobby && checkStatus !== "failed" ? applyUpdate() : void checkUpdates()}
            >
              {checkStatus === "checking" ? "Checking…" : updateReady && inLobby && checkStatus !== "failed" ? "Refresh now" : "Check for updates"}
            </button>
          </div>
          <p role="status" className="mt-1 text-xs text-muted">
            {checkStatus === "failed" ? "Couldn’t check for updates. Check your connection and try again."
              : updateReady ? inLobby ? "Update ready. Close Settings to update automatically when idle." : "Update ready. Return to the lobby after your sprint to update."
              : checkStatus === "current" ? "You’re up to date." : null}
          </p>
        </div>

        <p className="mt-4 text-center text-xs text-muted">Settings and your username are saved on this device.</p>
      </div>
    </div>
  );
}

function SwitchRow({
  icon,
  label,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-3.5 rounded-2xl px-2 py-3 text-left transition hover:bg-paper/70"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl border-2 border-ink/12 bg-paper text-ink">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[0.98rem] font-bold text-ink">{label}</span>
        <span className="mt-0.5 block text-[0.8rem] leading-snug text-muted">{description}</span>
      </span>
      <span
        aria-hidden
        className={`relative h-7 w-12 shrink-0 rounded-full border-2 border-ink transition-colors ${checked ? "bg-gold" : "bg-paper-deep"}`}
      >
        <span
          className={`absolute top-[2px] size-[20px] rounded-full border-2 border-ink bg-cream transition-transform duration-200 ${
            checked ? "translate-x-[22px]" : "translate-x-[2px]"
          }`}
        />
      </span>
    </button>
  );
}
