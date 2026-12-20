import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CloudOff, Expand, Keyboard, LockKeyhole, Smartphone, Zap } from "lucide-react";
import { InstallNowButton, InstallTabs } from "@/components/install/InstallTabs";
import { PhoneMockup } from "@/components/landing/InstallSection";
import { OG_IMAGE, TWITTER_IMAGE } from "@/lib/seo";

const description =
  "Install KanaFlick as a progressive web app on iPhone, iPad, Android or desktop in four steps or fewer. Works full-screen, launches from your home screen and keeps practising offline.";

export const metadata: Metadata = {
  title: "Install the app",
  description,
  alternates: { canonical: "/install" },
  openGraph: {
    title: "Install KanaFlick · KanaFlick",
    description,
    url: "/install",
    images: [OG_IMAGE],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Install KanaFlick · KanaFlick",
    description,
    images: [TWITTER_IMAGE],
  },
};

const PERKS = [
  {
    icon: Expand,
    title: "Full-screen, no browser bars",
    copy: "Launched from your home screen, KanaFlick opens in its own standalone window with the status bar tinted to match.",
  },
  {
    icon: CloudOff,
    title: "Offline-ready",
    copy: "The app shell and 8,337-word dictionary are cached on your device after your first visit.",
  },
  {
    icon: Zap,
    title: "Instant launch, tiny footprint",
    copy: "No app store, no account, no 200 MB download. Updates load automatically when the lobby is idle. You can also check in Settings.",
  },
  {
    icon: LockKeyhole,
    title: "Your player identity",
    copy: "Your browser remembers you with a cookie. Your username, tag and best online score are public.",
  },
];

const KEYBOARDS = [
  {
    platform: "iPhone & iPad",
    accent: "bg-gold",
    steps: [
      "Open Settings → General → Keyboard → Keyboards → Add New Keyboard.",
      "Choose Japanese → Kana, then tap Done.",
      "Turn on Flick Only under Keyboards → Japanese (optional but recommended).",
      "While typing, hold the globe key to switch to Japanese. With Flick Only on, one 12-key pad appears.",
    ],
  },
  {
    platform: "Android · Gboard",
    accent: "bg-paper-deep",
    steps: [
      "Open Gboard Settings → Languages → Add keyboard.",
      "Choose Japanese → 12 keys → Done.",
      "Under Languages, tap Japanese and turn on Flick only.",
      "Tap the globe key beside the space bar to switch between English and Japanese.",
    ],
  },
  {
    platform: "Desktop · Windows & macOS",
    accent: "bg-gold",
    steps: [
      "Windows: Settings → Time & language → Language & region → Add a language → 日本語.",
      "macOS: System Settings → Keyboard → Text Input → Edit → + → Japanese – Romaji.",
      "Switch input with Win + Space (Windows) or the globe / Control + Space (macOS).",
      "Type kana directly into the game in Keyboard mode — hiragana is matched to katakana targets for you.",
    ],
  },
];

export default function InstallPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="sunburst pointer-events-none absolute inset-x-0 top-0 h-[620px] opacity-75" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-x-0 top-0 h-[620px] opacity-50 [mask-image:linear-gradient(to_bottom,#000,transparent)]" aria-hidden />

      <section className="relative pb-14 pt-12 md:pb-20 md:pt-16">
        <div className="site-container grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-flame" aria-hidden />
              Install · Progressive Web App
            </p>
            <h1 className="mt-5 font-display text-[clamp(2.8rem,6.2vw,4.9rem)] font-extrabold leading-[0.92] tracking-[-0.052em] text-ink">
              Your home screen called.
              <br />
              It wants{" "}
              <span className="font-serif text-[1.1em] font-normal italic text-flame">KanaFlick.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[1.06rem] leading-relaxed text-ink/75">
              KanaFlick is a progressive web app, which means it installs straight from your browser — no app store, no
              account, free updates. Pick your device below and you&apos;ll be flicking from the home screen in
              under a minute.
            </p>
            <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <InstallNowButton />
              <Link href="/play?mode=ranked" className="btn btn-outline">
                Skip ahead and play
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink/70">
              <li className="inline-flex items-center gap-1.5">
                <Smartphone className="size-4 text-flame" aria-hidden /> iOS 16.4+ · Android · Desktop
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CloudOff className="size-4 text-flame" aria-hidden /> Offline after first load
              </li>
              <li className="inline-flex items-center gap-1.5">
                <LockKeyhole className="size-4 text-flame" aria-hidden /> No account required
              </li>
            </ul>
          </div>
          <PhoneMockup />
        </div>
      </section>

      <section className="relative pb-16 md:pb-24">
        <div className="site-container">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="kicker text-flame">Install in four steps or fewer</p>
              <h2 className="mt-2 font-display text-[clamp(2rem,4.4vw,3.2rem)] font-extrabold leading-[0.95] tracking-[-0.045em] text-ink">
                Pick your device.
              </h2>
            </div>
            <p className="max-w-md text-[0.97rem] leading-relaxed text-muted">
              The tab below is pre-selected for your device when we can tell. If you&apos;re reading on a different
              device, just choose it manually.
            </p>
          </div>
          <InstallTabs />
        </div>
      </section>

      <section id="keyboard" className="relative border-y-2 border-ink/10 bg-paper-deep/55 py-16 md:py-24">
        <div className="site-container">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-moss" aria-hidden />
              Two-minute setup
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.1rem,4.5vw,3.3rem)] font-extrabold leading-[0.96] tracking-[-0.045em] text-ink">
              Add a Japanese keyboard{" "}
              <span className="font-serif text-[1.08em] font-normal italic text-flame">to your device.</span>
            </h2>
            <p className="mt-4 text-[1.02rem] leading-relaxed text-muted">
              KanaFlick is built around your phone&apos;s own 10-key flick keyboard (or any Japanese IME on desktop),
              so typing feels exactly like texting in Japanese.
            </p>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {KEYBOARDS.map((board) => (
              <article key={board.platform} className="panel-soft flex flex-col bg-cream p-6">
                <div className="flex items-center gap-3">
                  <span className={`grid size-11 place-items-center rounded-2xl border-2 border-ink shadow-[2px_2px_0_0_#17203a] ${board.accent}`}>
                    <Keyboard className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-display text-[1.2rem] font-extrabold tracking-[-0.02em] text-ink">{board.platform}</h3>
                </div>
                <ol className="mt-5 space-y-3.5">
                  {board.steps.map((step, index) => (
                    <li key={step} className="flex items-start gap-3 text-[0.93rem] leading-relaxed text-ink/75">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-paper font-display text-[0.68rem] font-extrabold text-ink">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>

          <p className="mt-5 rounded-2xl border border-ink/12 bg-cream/70 px-4 py-3.5 text-sm leading-relaxed text-muted">
            Tap Start to open your keyboard. Use the globe key or keyboard switcher to select Japanese Kana.
          </p>
        </div>
      </section>

      <section className="relative py-16 md:py-24">
        <div className="site-container">
          <div className="mb-8 max-w-2xl">
            <p className="kicker text-flame">Why it feels like a real app</p>
            <h2 className="mt-2 font-display text-[clamp(2.1rem,4.5vw,3.3rem)] font-extrabold leading-[0.96] tracking-[-0.045em] text-ink">
              Small app energy.
              <br />
              <span className="font-serif text-[1.08em] font-normal italic text-flame">Big kana energy.</span>
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PERKS.map((perk) => {
              const Icon = perk.icon;
              return (
                <article key={perk.title} className="rounded-[26px] border border-ink/15 bg-cream/85 p-6">
                  <span className="grid size-11 place-items-center rounded-2xl border-2 border-ink bg-gold text-ink shadow-[2px_2px_0_0_#17203a]">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-[1.18rem] font-extrabold leading-tight tracking-[-0.02em] text-ink">{perk.title}</h3>
                  <p className="mt-2 text-[0.93rem] leading-relaxed text-muted">{perk.copy}</p>
                </article>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-[30px] border-2 border-ink bg-ink p-6 text-cream shadow-[6px_6px_0_0_#ffd28b] sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="font-display text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold">Installed and ready?</p>
              <p className="mt-2 max-w-2xl font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] sm:text-3xl">
                Sixty kana are waiting for you.
              </p>
            </div>
            <Link href="/play?mode=ranked" className="btn btn-gold shrink-0">
              Play for free
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
