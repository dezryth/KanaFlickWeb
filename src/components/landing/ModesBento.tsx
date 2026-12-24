import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Check, Clock, Keyboard, Smartphone } from "lucide-react";

const MINI_FEATURES = [
  {
    icon: BookOpen,
    tint: "bg-gold",
    title: "8,337 real words",
    copy: "Kanji, hiragana and katakana pulled straight from the KanaFlick dictionary, each with a plain-English meaning.",
    href: "/#faq",
    linkLabel: "About the word list",
  },
  {
    icon: Keyboard,
    tint: "bg-paper-deep",
    title: "Made for your real keyboard",
    copy: "Tap Start and your phone's Japanese flick keyboard opens. Already use one? It just works — and desktop users can try Practice & Learn.",
    href: "/#flick-pad",
    linkLabel: "Flick keyboard guide",
  },
  {
    icon: Smartphone,
    tint: "bg-gold",
    title: "Install once, play offline",
    copy: "Add KanaFlick to your home screen like a real app. The words and your personal bests stay with you.",
    href: "/install",
    linkLabel: "Install guide",
  },
];

export function ModesBento() {
  return (
    <section id="modes" className="relative py-20 md:py-28">
      <div className="site-container">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-flame" aria-hidden />
              How to play
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.9rem)] font-extrabold leading-[0.95] tracking-[-0.045em] text-ink">
              One sprint.
              <br />
              One more <span className="font-serif text-[1.08em] font-normal italic text-flame">rank</span> to chase.
            </h2>
          </div>
          <p className="max-w-sm text-[1.02rem] leading-relaxed text-muted md:pb-1">
            Pick a username and type 60 kana. Your fastest sprint earns your spot on the global leaderboard.
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Practice */}
          <article className="relative overflow-hidden rounded-[32px] border-2 border-ink bg-cream p-6 shadow-[7px_7px_0_0_#17203a] sm:p-8 lg:col-span-7 lg:p-9">
            <span className="pointer-events-none absolute -bottom-16 -left-8 select-none font-jp text-[15rem] font-black leading-none text-ink/[0.035]" aria-hidden>
              あ
            </span>
            <div className="relative flex h-full flex-col gap-8 sm:flex-row sm:items-stretch sm:gap-6">
              <div className="flex flex-1 flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-paper px-3 py-1.5 font-display text-[0.68rem] font-bold uppercase tracking-[0.16em] text-ink">
                    <Clock className="size-3.5" aria-hidden />
                    Flick typing
                  </span>
                  <span className="text-xs font-semibold text-muted">Your keyboard or ours</span>
                </div>
                <h3 className="mt-5 font-display text-[2.15rem] font-extrabold leading-[0.98] tracking-[-0.04em] text-ink sm:text-[2.5rem]">
                  Find your
                  <br />
                  own <span className="font-serif text-[1.1em] font-normal italic text-moss">rhythm.</span>
                </h3>
                <p className="mt-4 max-w-md text-[1rem] leading-relaxed text-muted">
                  Read the kana under each word and type them in order. Finish a word and the next one appears automatically.
                </p>
                <ul className="mt-5 space-y-2.5 text-[0.95rem] font-medium text-ink/80">
                  {["Use your phone’s Japanese keyboard", "Type hiragana for katakana prompts", "Try the interactive demo below"].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full bg-moss text-cream">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 sm:mt-auto sm:pt-7">
                  <Link href="#flick-pad" className="btn btn-outline">
                    Try a flick
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </div>

              {/* Mini practice stack */}
              <div className="relative hidden min-h-[290px] w-[42%] shrink-0 sm:block" aria-hidden>
                <div className="absolute right-0 top-2 w-[92%] -rotate-[5deg] rounded-[24px] border-2 border-ink bg-paper p-4 shadow-[4px_4px_0_0_#17203a]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[0.6rem] font-bold uppercase tracking-[0.18em] text-ink/45">Up next</span>
                    <span className="font-jp text-[0.65rem] font-bold text-ink/40">ねこ</span>
                  </div>
                  <div className="mt-4 flex items-end justify-between">
                    <span className="font-jp text-[2.1rem] font-black leading-none text-ink/80">猫</span>
                    <span className="pb-1 text-xs font-semibold text-muted">cat</span>
                  </div>
                </div>
                <div className="absolute bottom-3 left-0 w-[96%] rotate-[2deg] rounded-[26px] border-2 border-ink bg-gold p-5 shadow-[6px_6px_0_0_#17203a]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-display text-[0.62rem] font-bold uppercase tracking-[0.18em] text-ink/65">
                      <span className="size-2 rounded-full bg-flame" />
                      Now typing
                    </span>
                    <span className="font-jp text-[0.65rem] font-bold text-ink/50">02 / 01</span>
                  </div>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <span className="grid size-[3.4rem] place-items-center rounded-2xl border-2 border-ink bg-ink font-jp text-[1.9rem] font-black leading-none text-gold">
                      つ
                    </span>
                    <span className="animate-cursor grid size-[3.4rem] place-items-center rounded-2xl border-2 border-dashed border-ink bg-cream font-jp text-[1.9rem] font-black leading-none text-ink">
                      き
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-ink/15 pt-3">
                    <span className="font-display text-sm font-bold text-ink">moon</span>
                    <span className="rounded-full border border-ink/20 bg-cream/60 px-2.5 py-1 font-jp text-[0.65rem] font-bold text-ink/65">つぎ → そら</span>
                  </div>
                </div>
                <span className="absolute -right-2 bottom-[38%] grid size-14 rotate-[10deg] place-items-center rounded-2xl border-2 border-ink bg-cream font-display text-[0.65rem] font-extrabold uppercase leading-tight tracking-wider text-flame shadow-[3px_3px_0_0_#17203a]">
                  take
                  <br />
                  it easy
                </span>
              </div>
            </div>
          </article>

          {/* Ranked */}
          <article className="relative overflow-hidden rounded-[32px] border-2 border-ink bg-ink p-6 text-cream shadow-[7px_7px_0_0_#bb402a] sm:p-8 lg:col-span-5 lg:p-9">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                background: "repeating-conic-gradient(from 4deg at 92% 0%, rgba(255,210,139,0.22) 0deg 8deg, transparent 8deg 16deg)",
                WebkitMaskImage: "radial-gradient(circle at 92% 0%, #000 0%, transparent 64%)",
                maskImage: "radial-gradient(circle at 92% 0%, #000 0%, transparent 64%)",
              }}
              aria-hidden
            />
            <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-gold" aria-hidden />
            <span className="pointer-events-none absolute right-7 top-8 z-10 grid size-16 -rotate-6 place-items-center rounded-2xl border-2 border-ink bg-flame font-display text-3xl font-extrabold text-cream shadow-[4px_4px_0_0_#17203a]" aria-hidden>
              S
            </span>

            <div className="relative flex h-full flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1.5 font-display text-[0.68rem] font-bold uppercase tracking-[0.16em] text-ink">
                  <span className="size-1.5 rounded-full bg-flame" aria-hidden />
                  Ranked sprint
                </span>
                <span className="hidden text-xs font-semibold text-cream/60 min-[440px]:inline">The main event</span>
              </div>
              <h3 className="mt-5 max-w-[18rem] font-display text-[2.15rem] font-extrabold leading-[0.98] tracking-[-0.04em] text-cream sm:text-[2.5rem]">
                60 kana.
                <br />
                One <span className="font-serif text-[1.1em] font-normal italic text-gold">clean</span> run.
              </h3>
              <p className="mt-4 max-w-md text-[1rem] leading-relaxed text-cream/70">
                Finish the word that takes you to 60 kana or more. Every kana in that final word counts. Your speed is measured in kana per minute.
              </p>

              <div className="mt-7 rounded-[22px] border border-cream/15 bg-white/[0.045] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[0.62rem] font-bold uppercase tracking-[0.18em] text-cream/50">Example run</span>
                  <span className="font-display text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold">Grade A+</span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <div>
                    <div className="font-display text-[2.5rem] font-extrabold leading-none tracking-[-0.05em] text-cream">128.4</div>
                    <div className="mt-1.5 text-xs font-semibold text-cream/55">kana per minute</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-[0.62rem] font-bold uppercase tracking-[0.18em] text-cream/45">Time</div>
                    <div className="mt-1 font-display text-2xl font-extrabold text-gold">28.0s</div>
                  </div>
                </div>
                <div className="mt-4 flex gap-1" aria-hidden>
                  {Array.from({ length: 15 }).map((_, index) => (
                    <span key={index} className={`h-1.5 flex-1 rounded-full ${index < 14 ? "bg-gold" : "bg-cream/15"}`} />
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[0.65rem] font-semibold text-cream/45">
                  <span>0</span>
                  <span>60 kana</span>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-auto sm:pt-7">
                <Link href="/play?mode=ranked" className="btn btn-gold">
                  Take the sprint
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href="/ranks" className="inline-flex items-center gap-1 text-sm font-bold text-cream/75 underline decoration-cream/30 underline-offset-4 transition hover:text-cream">
                  Rank thresholds
                  <ArrowUpRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
          </article>
        </div>

        {/* Three supporting features */}
        <div className="mt-5 grid gap-5 md:grid-cols-3 lg:mt-6">
          {MINI_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="group relative flex flex-col rounded-[26px] border border-ink/15 bg-cream/80 p-6 transition duration-200 hover:-translate-y-1 hover:border-ink hover:bg-cream hover:shadow-[5px_5px_0_0_#17203a]">
                <span className={`grid size-11 place-items-center rounded-2xl border-2 border-ink text-ink shadow-[2px_2px_0_0_#17203a] ${feature.tint}`}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-[1.35rem] font-extrabold tracking-[-0.025em] text-ink">{feature.title}</h3>
                <p className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-muted">{feature.copy}</p>
                <Link href={feature.href} className="mt-4 inline-flex w-fit items-center gap-1.5 font-display text-sm font-bold text-flame">
                  {feature.linkLabel}
                  <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
