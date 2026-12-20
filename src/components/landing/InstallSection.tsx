import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, CloudOff, Expand, Smartphone, Sparkles } from "lucide-react";
import { InstallNowButton, InstallTabs } from "@/components/install/InstallTabs";

const PERKS = [
  { icon: Expand, label: "Full-screen, app-like feel" },
  { icon: CloudOff, label: "Offline play after first visit" },
  { icon: Smartphone, label: "One tap from your home screen" },
  { icon: Sparkles, label: "No app store, no download size" },
];

export function PhoneMockup() {
  return (
    <div className="relative mx-auto mt-10 w-[218px] sm:mx-0" aria-hidden>
      <div className="rounded-[42px] border-[7px] border-ink bg-ink p-1.5 shadow-[10px_10px_0_0_#17203a]">
        <div className="relative h-[416px] overflow-hidden rounded-[33px] bg-ink">
          <Image src="/assets/sunset.jpg" alt="" fill sizes="220px" className="object-cover object-[55%_50%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/35 via-ink/10 to-ink/75" />
          <div className="relative flex h-full flex-col px-4 pb-4 pt-3 text-cream">
            <div className="flex items-center justify-between px-1 text-[0.65rem] font-bold">
              <span>9:41</span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-3.5 rounded-[2px] border border-cream/80" />
                <span className="h-2 w-3 rounded-[2px] bg-cream/85" />
              </span>
            </div>

            <div className="mt-10 grid grid-cols-4 gap-x-3 gap-y-5">
              <div className="flex flex-col items-center gap-1.5">
                <span className="relative block size-[46px] overflow-hidden rounded-[13px] shadow-[0_4px_10px_rgba(0,0,0,0.35)] ring-1 ring-white/25">
                  <Image src="/icons/icon-192.png" alt="" width={46} height={46} className="size-full" />
                </span>
                <span className="rounded-md bg-ink/40 px-1.5 py-0.5 text-[0.58rem] font-bold backdrop-blur-sm">KanaFlick</span>
              </div>
              {[
                "bg-gold",
                "bg-moss",
                "bg-cream",
                "bg-[#e8b59f]",
                "bg-[#7d94c4]",
                "bg-paper-deep",
                "bg-flame",
              ].map((tone, index) => (
                <span key={tone} className={`size-[46px] rounded-[13px] opacity-80 shadow-[0_4px_10px_rgba(0,0,0,0.25)] ring-1 ring-white/15 ${tone}`}>
                  <span className="sr-only">Home screen app placeholder {index + 1}</span>
                </span>
              ))}
            </div>

            <div className="mt-auto flex items-center justify-between rounded-[22px] border border-cream/15 bg-ink/35 px-4 py-2.5 backdrop-blur-md">
              {["bg-gold", "bg-cream/80", "bg-flame", "bg-moss"].map((tone) => (
                <span key={tone} className={`size-8 rounded-[10px] ${tone}`} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -right-4 top-[4.6rem] rotate-[4deg] rounded-2xl border-2 border-ink bg-gold px-3 py-2 font-display text-[0.68rem] font-extrabold text-ink shadow-[3px_3px_0_0_#17203a] sm:-right-8">
        Added to Home Screen ✓
      </div>
      <div className="absolute -left-3 bottom-[4.8rem] -rotate-[5deg] rounded-2xl border-2 border-ink bg-cream px-3 py-2 font-display text-[0.68rem] font-extrabold text-ink shadow-[3px_3px_0_0_#17203a] sm:-left-7">
        Opens full-screen
      </div>
    </div>
  );
}

export function InstallSection() {
  return (
    <section id="install" className="relative overflow-hidden border-y-2 border-ink/10 bg-paper-deep/55 py-20 md:py-28">
      <div className="sunburst pointer-events-none absolute inset-0 opacity-45" style={{ "--sun-x": "12%", "--sun-y": "88%" } as CSSProperties} aria-hidden />
      <div className="site-container relative">
        <div className="grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
          <div>
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-flame" aria-hidden />
              Home-screen ready
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.3rem,4.8vw,3.95rem)] font-extrabold leading-[0.94] tracking-[-0.045em] text-ink">
              Take KanaFlick{" "}
              <span className="font-serif text-[1.1em] font-normal italic text-flame">with you.</span>
            </h2>
            <p className="mt-5 max-w-lg text-[1.03rem] leading-relaxed text-muted">
              KanaFlick is a progressive web app: it installs straight from your browser, opens full-screen with its own
              icon, and keeps practising when your train goes underground.
            </p>

            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {PERKS.map((perk) => {
                const Icon = perk.icon;
                return (
                  <li key={perk.label} className="flex items-center gap-2.5 text-[0.93rem] font-semibold text-ink/80">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-ink/15 bg-cream text-flame">
                      <Icon className="size-3.5" aria-hidden />
                    </span>
                    {perk.label}
                  </li>
                );
              })}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
              <InstallNowButton />
              <Link href="/install" className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-display text-sm font-bold text-flame underline decoration-flame/30 underline-offset-4 hover:decoration-flame">
                Full install guide
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>

            <PhoneMockup />
          </div>

          <div className="lg:pt-2">
            <div className="mb-4 flex items-center gap-2 font-display text-sm font-bold text-ink/60">
              <Smartphone className="size-4 text-flame" aria-hidden />
              Pick your device — four steps or fewer
            </div>
            <InstallTabs />
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-ink/10 bg-cream/55 px-4 py-3 text-sm leading-relaxed text-muted">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-moss text-cream">
                <Check className="size-3" strokeWidth={3} aria-hidden />
              </span>
              <p>
                <strong className="font-bold text-ink">No Japanese keyboard yet?</strong> KanaFlick is built around the
                flick keyboard you already use to text — and setting one up takes two minutes with our{" "}
                <Link href="/install#keyboard" className="link-underline font-bold text-flame">
                  keyboard setup guide
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
