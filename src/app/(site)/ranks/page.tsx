import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Flag, Target, Timer } from "lucide-react";
import { RankSimulator } from "@/components/rank/RankSimulator";
import { OG_IMAGE, TWITTER_IMAGE } from "@/lib/seo";

const description =
  "KanaFlick's rank ladder explained: S rank starts at 130 CPM and every grade down to F has its own threshold. See what 60 kana at your pace looks like, and exactly how CPM is calculated.";

export const metadata: Metadata = {
  title: "How ranks work",
  description,
  alternates: { canonical: "/ranks" },
  openGraph: {
    title: "How ranks work · KanaFlick",
    description,
    url: "/ranks",
    images: [OG_IMAGE],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "How ranks work · KanaFlick",
    description,
    images: [TWITTER_IMAGE],
  },
};

const RULES = [
  {
    icon: Timer,
    number: "01",
    title: "The clock starts with you",
    copy: (
      <>
        Timing begins on your first keystroke, not when the word appears. It stops while you pause and restarts on the
        next character after you resume. Pausing makes the sprint ineligible for the global leaderboard.
      </>
    ),
  },
  {
    icon: Target,
    number: "02",
    title: "Only correct kana count",
    copy: (
      <>
        Your live score is the kana you have completed plus the correct prefix of the word in progress. A wrong kana
        simply doesn&apos;t count and has to be deleted — fixing it costs time, never extra points.
      </>
    ),
  },
  {
    icon: Flag,
    number: "03",
    title: "Finish the word, keep every kana",
    copy: (
      <>
        Ranked ends when you complete the word that takes your total to 60 kana or more. Every kana in that final word
        counts, which makes a long last word a small gift.
      </>
    ),
  },
];

export default function RanksPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="sunburst pointer-events-none absolute inset-x-0 top-0 h-[680px] opacity-75" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-x-0 top-0 h-[680px] opacity-50 [mask-image:linear-gradient(to_bottom,#000,transparent)]" aria-hidden />

      <section className="relative pb-6 pt-12 md:pb-10 md:pt-16">
        <div className="site-container">
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-flame" aria-hidden />
              Ranks & scoring
            </p>
            <h1 className="mt-5 font-display text-[clamp(2.8rem,7vw,5.4rem)] font-extrabold leading-[0.9] tracking-[-0.055em] text-ink">
              Can you reach{" "}
              <span className="font-serif text-[1.1em] font-normal italic text-flame">S?</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-[1.06rem] leading-relaxed text-ink/75">
              Your grade comes from your speed in characters per minute (CPM). Drag the slider to see what happens when
              you type 60 kana faster or slower — then go earn it.
            </p>
            <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border-2 border-ink bg-cream px-4 py-2 text-sm font-bold text-ink shadow-[3px_3px_0_0_#17203a]">
              <span className="font-serif text-xl italic text-flame">CPM</span>
              <span className="text-ink/45">=</span>
              correct kana <span className="text-ink/45">×</span> 60 <span className="text-ink/45">÷</span> active seconds
            </div>
          </div>
        </div>
      </section>

      <section className="relative pb-16 pt-6 md:pb-24">
        <div className="site-container">
          <RankSimulator showCta initialSpeedSlider={172} />
        </div>
      </section>

      <section className="relative pb-20 md:pb-28">
        <div className="site-container">
          <div className="mb-8 max-w-2xl">
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-moss" aria-hidden />
              What counts
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.1rem,4.5vw,3.4rem)] font-extrabold leading-[0.95] tracking-[-0.045em] text-ink">
              Three rules. <span className="font-serif text-[1.08em] font-normal italic text-flame">No tricks.</span>
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {RULES.map((rule) => {
              const Icon = rule.icon;
              return (
                <article key={rule.number} className="panel-soft relative flex flex-col overflow-hidden bg-cream/85 p-6 transition duration-200 hover:-translate-y-1 hover:border-ink hover:shadow-[5px_5px_0_0_#17203a]">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl border-2 border-ink bg-gold text-ink shadow-[3px_3px_0_0_#17203a]">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="font-display text-4xl font-extrabold tracking-[-0.05em] text-ink/10" aria-hidden>
                      {rule.number}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-[1.35rem] font-extrabold leading-tight tracking-[-0.025em] text-ink">{rule.title}</h3>
                  <p className="mt-2.5 text-[0.96rem] leading-relaxed text-muted">{rule.copy}</p>
                </article>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-[28px] border-2 border-ink bg-ink p-6 text-cream shadow-[6px_6px_0_0_#ffd28b] sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="font-display text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold">One more detail</p>
              <p className="mt-2 max-w-2xl text-[1.02rem] leading-relaxed text-cream/80">
                Your grade uses the full, unrounded CPM. A 129.96 rounds to 130.0 on the card but is still A+ on the
                ladder — only a true 130 earns S.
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
