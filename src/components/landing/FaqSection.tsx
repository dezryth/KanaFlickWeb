import Link from "next/link";
import { ArrowUpRight, MessageCircleQuestion, Plus } from "lucide-react";

const FAQS = [
  {
    q: "Do I need to know Japanese to play?",
    a: (
      <>
        Not at all. Every prompt shows the kana you need to type and a plain-English meaning, so you can learn the
        shapes and sounds as you go. If you already read kana, the ranked sprint is a pure speed test — and a very
        addictive one.
      </>
    ),
  },
  {
    q: "Do I need a Japanese keyboard on my phone?",
    a: (
      <>
        For the best experience, yes: KanaFlick is built around your phone&apos;s own 10-key flick keyboard (or any
        Japanese IME on desktop). Tap Start and it opens automatically — hiragana is matched to katakana targets for
        you, even in mixed words like コピーする. Setting one up takes about two minutes with our{" "}
        <Link href="/install#keyboard" className="link-underline font-bold text-flame">
          keyboard setup guide
        </Link>. You can try the <Link href="#flick-pad" className="font-bold text-flame underline">flick demo</Link> without installing a keyboard.
      </>
    ),
  },
  {
    q: "How exactly is CPM calculated?",
    a: (
      <>
        CPM = correct kana × 60 ÷ active seconds. The clock starts on your first keystroke, stops while you pause, and
        restarts on the next keystroke after you resume. Paused sprints are unranked. Only the correct prefix of the current word counts. Fixing a
        typo costs time — there is no extra penalty.
      </>
    ),
  },
  {
    q: "How does the ranked sprint end?",
    a: (
      <>
        When you finish the word that takes your total to 60 kana or more. Every kana in that last word counts toward
        your score, so a long final word can push you past 60. Your grade comes from the full, unrounded CPM.
      </>
    ),
  },
  {
    q: "What are the rank thresholds?",
    a: (
      <>
        From the top: <strong className="font-bold text-ink">S</strong> 130+, <strong className="font-bold text-ink">A+</strong>{" "}
        120, <strong className="font-bold text-ink">A</strong> 110, <strong className="font-bold text-ink">B+</strong> 100,{" "}
        <strong className="font-bold text-ink">B</strong> 95, <strong className="font-bold text-ink">C+</strong> 80,{" "}
        <strong className="font-bold text-ink">C</strong> 60, <strong className="font-bold text-ink">D+</strong> 40,{" "}
        <strong className="font-bold text-ink">D</strong> 20, <strong className="font-bold text-ink">F</strong> 0.{" "}
        <Link href="/ranks" className="link-underline font-bold text-flame">
          Play with the rank simulator
        </Link>
      </>
    ),
  },
  {
    q: "Is KanaFlick free? Do I need an account?",
    a: (
      <>
        Yes. Play for free with a username. Online runs publish your name, player tag and best speed. Choose a nickname you’re happy to share.
      </>
    ),
  },
  {
    q: "Does it work offline?",
    a: (
      <>
        Once KanaFlick has been opened while online, the app shell and 8,337-word dictionary are cached on your
        device, so you can play unranked without a signal. Opening a friend&apos;s challenge link or
        loading a new result card still needs a connection.
      </>
    ),
  },
  {
    q: "How do I keep my leaderboard spot?",
    a: (
      <>
        Your browser saves a private cookie that identifies you. Keep playing in the same browser to beat your best.
        Clearing site data or switching browsers creates a new player, even with the same name. A unique tag tells namesakes apart.
      </>
    ),
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="relative py-20 md:py-28">
      <div className="site-container">
        <div className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-14">
          <div>
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-flame" aria-hidden />
              Good to know
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.3rem,4.8vw,3.9rem)] font-extrabold leading-[0.95] tracking-[-0.045em] text-ink">
              Questions,
              <br />
              <span className="font-serif text-[1.1em] font-normal italic text-flame">answered.</span>
            </h2>
            <p className="mt-5 max-w-sm text-[1.02rem] leading-relaxed text-muted">
              Everything about scoring, ranks, keyboards and what stays on your device. Still curious about something?
            </p>
            <a
              href="mailto:hello@scottrchristian.com"
              className="mt-5 inline-flex items-center gap-2 rounded-2xl border-2 border-ink/15 bg-cream px-4 py-3 font-display text-sm font-bold text-ink transition hover:border-ink"
            >
              <MessageCircleQuestion className="size-4 text-flame" aria-hidden />
              hello@scottrchristian.com
              <ArrowUpRight className="size-4 text-ink/50" aria-hidden />
            </a>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, index) => (
              <details
                key={item.q}
                name="kanaflick-faq"
                className="group rounded-[22px] border-2 border-ink/12 bg-cream/85 transition-colors open:border-ink open:bg-cream open:shadow-[4px_4px_0_0_#17203a]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4.5 font-display text-[1.06rem] font-bold tracking-[-0.015em] text-ink marker:content-none sm:px-6 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-baseline gap-3">
                    <span className="font-jp text-xs font-bold text-flame" aria-hidden>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {item.q}
                  </span>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink/15 bg-paper text-ink transition-transform duration-200 group-open:rotate-45 group-open:border-ink group-open:bg-gold" aria-hidden>
                    <Plus className="size-4" strokeWidth={2.5} />
                  </span>
                </summary>
                <div className="px-5 pb-5 pl-[3.1rem] text-[0.96rem] leading-relaxed text-muted sm:px-6 sm:pb-6 sm:pl-[3.4rem]">{item.a}</div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
