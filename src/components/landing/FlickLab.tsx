"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Eraser, Hand, Keyboard, Move, Sparkles } from "lucide-react";
import { FlickPad } from "@/components/play/FlickPad";
import { applyKeypadKey, type KeypadKey } from "@/lib/keypad";

const STEPS = [
  {
    number: "01",
    icon: Hand,
    title: "Tap for the main kana",
    copy: "Each key starts with its centre kana. Tap あ for あ, か for か, さ for さ.",
    accent: "bg-gold",
  },
  {
    number: "02",
    icon: Move,
    title: "Flick for the whole family",
    copy: "Press and flick left, up, right or down. On あ that gives you い, う, え, お.",
    accent: "bg-paper-deep",
  },
  {
    number: "03",
    icon: Sparkles,
    title: "Shape it with 小 and ゛",
    copy: "The 小 key shrinks the last kana (つ → っ, よ → ょ). ゛ voices it (か → が, は → ば → ぱ).",
    accent: "bg-gold",
  },
];

const MAX_SANDBOX_LENGTH = 28;

/**
 * Explains the 10-key flick keyboard most players already use on their phone.
 * The demo is separate from timed runs.
 */
export function FlickLab() {
  const [raw, setRaw] = useState("");
  const [touched, setTouched] = useState(false);

  const onKey = (key: KeypadKey) => {
    setTouched(true);
    setRaw((current) => applyKeypadKey(current, key, { maxLength: MAX_SANDBOX_LENGTH }));
  };

  return (
    <section id="flick-pad" className="relative overflow-hidden py-20 md:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-ink/10" aria-hidden />
      <div className="site-container relative">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_0.92fr] lg:gap-16">
          <div>
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-moss" aria-hidden />
              Built for thumbs
            </p>
            <h2 className="mt-4 max-w-xl font-display text-[clamp(2.3rem,5vw,4rem)] font-extrabold leading-[0.95] tracking-[-0.045em] text-ink">
              <span className="block">Bring your own</span>
              <span className="block font-serif text-[1.08em] font-normal italic text-flame">flick keyboard.</span>
            </h2>
            <p className="mt-5 max-w-xl text-[1.05rem] leading-relaxed text-muted">
              Each of the ten main keys groups kana by sound. Start on か and a short flick gives you
              き, く, け or こ. Try the demo here, then use your phone’s Japanese keyboard or a desktop IME for a sprint.
            </p>

            <ol className="mt-8 space-y-4">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <li key={step.number} className="flex items-start gap-4">
                    <span className={`relative grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-ink text-ink shadow-[3px_3px_0_0_#17203a] ${step.accent}`}>
                      <Icon className="size-5" aria-hidden />
                      <span className="absolute -right-2 -top-2 rounded-full border-2 border-ink bg-cream px-1.5 py-0.5 font-display text-[0.55rem] font-extrabold text-ink">
                        {step.number}
                      </span>
                    </span>
                    <div>
                      <h3 className="font-display text-[1.2rem] font-extrabold tracking-[-0.02em] text-ink">{step.title}</h3>
                      <p className="mt-1 max-w-lg text-[0.96rem] leading-relaxed text-muted">{step.copy}</p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-8 flex max-w-xl items-start gap-3 rounded-2xl border border-ink/15 bg-cream/75 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border-2 border-ink bg-ink text-gold">
                <Keyboard className="size-4.5" aria-hidden />
              </span>
              <div className="text-sm leading-relaxed text-ink/75">
                <strong className="font-bold text-ink">No Japanese keyboard set up yet?</strong> Our{" "}
                <Link href="/install#keyboard" className="link-underline inline-flex items-center gap-0.5 font-bold text-flame">
                  two-minute guide
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>{" "}
                covers iPhone, Android and desktop.
              </div>
            </div>
          </div>

          <div className="panel relative mx-auto w-full max-w-[480px] bg-cream p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-3 -top-3 size-16 rounded-full border-2 border-ink bg-gold" aria-hidden />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-moss">Interactive demo</p>
                <h3 className="font-display text-2xl font-bold">Try a flick</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRaw("");
                  setTouched(false);
                }}
                className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-ink/15 bg-paper px-3.5 py-2 font-display text-xs font-bold text-ink/70 transition hover:border-ink hover:text-ink"
              >
                <Eraser className="size-3.5" aria-hidden />
                Clear
              </button>
            </div>
            <p className="relative mt-2 text-xs leading-relaxed text-muted">
              Tap か for ka. Flick up for く (ku) or down for こ (ko). Try it here before setting up your keyboard.
            </p>

            <div className="relative mt-3 flex min-h-[5.4rem] items-center rounded-[22px] border-2 border-ink bg-ink px-5 py-4 text-cream shadow-[inset_0_2px_0_0_rgba(255,255,255,0.06)]">
              <span className="pointer-events-none absolute right-4 top-3 font-jp text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold/70">
                ひらがな
              </span>
              {raw ? (
                <output aria-live="polite" className="font-jp text-[2rem] font-black leading-tight tracking-[0.04em] text-cream sm:text-[2.35rem]">
                  {raw}
                  <span className="ml-0.5 inline-block h-[1.1em] w-[3px] translate-y-[0.14em] animate-pulse rounded-full bg-gold" aria-hidden />
                </output>
              ) : (
                <p className={`font-jp text-[1.45rem] font-bold tracking-[0.04em] ${touched ? "text-cream/60" : "text-cream/35"}`}>
                  ここに でます…
                </p>
              )}
            </div>

            <FlickPad onKey={onKey} compact className="mt-4" />

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
              <span className="mt-[5px] size-1.5 shrink-0 rounded-full bg-flame" aria-hidden />
              Touch or mouse: press a key, flick in a direction, release. On a keyboard: focus a key and use Enter or the
              arrow keys. Sprints use your device’s Japanese keyboard.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
