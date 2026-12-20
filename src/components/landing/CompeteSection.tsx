import Link from "next/link";
import { ArrowRight, ArrowUpRight, Image as ImageIcon, Link2, Swords, Trophy } from "lucide-react";
import { ShareCardArt } from "@/components/share/ShareCardArt";
import { SocialIcon } from "@/components/share/SocialIcons";
import { gradeForSpeed } from "@/lib/ranks";
import { buildSocialTargets, type SocialTarget } from "@/lib/social";
import { encodeShareCode, SAMPLE_RESULT } from "@/lib/share";

const SAMPLE_CODE = encodeShareCode(SAMPLE_RESULT);
const SAMPLE_GRADE = gradeForSpeed(SAMPLE_RESULT.cpm).grade;
const SAMPLE_TEXT = "I hit A+ rank on KanaFlick — 128.4 CPM in the 60-kana sprint. Think you can flick faster?";
const SAMPLE_URL = `https://kanaflick.com/r/${SAMPLE_CODE}`;
const SAMPLE_SOCIALS = buildSocialTargets(SAMPLE_URL, SAMPLE_TEXT);

const FEATURES = [
  {
    icon: ImageIcon,
    title: "Result cards that unfurl beautifully",
    copy: "Every challenge link ships with its own 1200×630 graphic, so X, LINE, Facebook and WhatsApp posts stop the scroll before anyone taps.",
  },
  {
    icon: Swords,
    title: "Race their exact pace",
    copy: "A challenge link drops your friend into a ranked run against your CPM, with a live ahead-or-behind readout while they type.",
  },
  {
    icon: Trophy,
    title: "Global leaderboard",
    copy: "Race players worldwide. Only your fastest sprint counts, and a unique tag separates players with the same name.",
  },
];

export function CompeteSection() {
  return (
    <section id="compete" className="relative overflow-hidden border-y-2 border-ink bg-flame text-cream">
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background: "repeating-conic-gradient(from 6deg at 88% 18%, rgba(255,210,139,0.26) 0deg 7deg, transparent 7deg 14deg)",
          WebkitMaskImage: "radial-gradient(circle at 88% 18%, #000 0%, transparent 66%)",
          maskImage: "radial-gradient(circle at 88% 18%, #000 0%, transparent 66%)",
        }}
        aria-hidden
      />
      <span className="pointer-events-none absolute -bottom-24 -left-10 select-none font-jp text-[17rem] font-black leading-none text-ink/[0.08]" aria-hidden>
        か
      </span>
      <div className="pointer-events-none absolute -right-24 top-1/3 size-80 rounded-full border-[30px] border-cream/10" aria-hidden />

      <div className="site-container relative grid items-center gap-14 py-20 md:py-28 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-cream/25 bg-ink/20 px-3.5 py-1.5 font-display text-[0.7rem] font-bold uppercase tracking-[0.18em] text-gold backdrop-blur-sm">
            <span className="size-2 rounded-full bg-gold" aria-hidden />
            Compete · Share · Challenge
          </p>
          <h2 className="mt-5 font-display text-[clamp(2.35rem,4.9vw,4.05rem)] font-extrabold leading-[0.94] tracking-[-0.045em] text-cream">
            Sixty kana is worth{" "}
            <span className="font-serif text-[1.1em] font-normal italic text-gold">bragging</span> about.
          </h2>
          <p className="mt-5 max-w-xl text-[1.04rem] leading-relaxed text-cream/80">
            Finish a ranked run and KanaFlick turns it into a sharp, shareable result card. Send the link to a friend and
            they can race your exact CPM in one tap — no account, no app store, no excuses.
          </p>

          <ul className="mt-8 space-y-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="flex items-start gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-ink bg-cream text-ink shadow-[3px_3px_0_0_#17203a]">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="flex flex-wrap items-center gap-2 font-display text-[1.18rem] font-extrabold tracking-[-0.02em] text-cream">
                      {feature.title}

                    </h3>
                    <p className="mt-1 max-w-lg text-[0.95rem] leading-relaxed text-cream/75">{feature.copy}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={`/r/${SAMPLE_CODE}`} className="btn btn-gold">
              See a live result card
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <Link href="/play?mode=ranked" className="btn border-cream bg-transparent text-cream shadow-[4px_4px_0_0_#17203a] hover:bg-cream hover:text-ink">
              Set your mark
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>

        {/* Share card composition */}
        <div className="relative mx-auto w-full min-w-0 max-w-[600px]">
          <div className="absolute -inset-x-6 -inset-y-8 rounded-[44px] border-2 border-dashed border-cream/25" aria-hidden />
          <div className="relative rotate-[-1.8deg] transition-transform duration-300 hover:rotate-0">
            <ShareCardArt
              name={SAMPLE_RESULT.name ?? "Kana Flicker"}
              cpm={SAMPLE_RESULT.cpm}
              grade={SAMPLE_GRADE}
              seconds={SAMPLE_RESULT.seconds}
              kana={SAMPLE_RESULT.kana}
              words={SAMPLE_RESULT.words}
              className="shadow-[10px_10px_0_0_#17203a]"
            />
            <div className="mx-5 flex items-center gap-2.5 rounded-b-2xl border-2 border-t-0 border-ink bg-ink px-4 py-3 text-cream shadow-[7px_7px_0_0_rgba(23,32,58,0.35)] sm:mx-8">
              <Link2 className="size-4 shrink-0 text-gold" aria-hidden />
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-cream/75 sm:text-[0.8rem]">
                kanaflick.com/r/<span className="text-gold">{SAMPLE_CODE}</span>
              </span>
              <span className="hidden shrink-0 rounded-full bg-cream/10 px-2.5 py-1 font-display text-[0.6rem] font-bold uppercase tracking-[0.14em] text-cream/70 sm:inline">
                Auto-generated
              </span>
            </div>
          </div>

          {/* Social proof chips */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2 rounded-full border border-cream/25 bg-ink/35 px-3 py-2 backdrop-blur-sm">
              <span className="font-display text-[0.62rem] font-bold uppercase tracking-[0.16em] text-cream/80">Share to</span>
              {SAMPLE_SOCIALS.map((social: SocialTarget) => (
                <span key={social.id} className="grid size-7 place-items-center rounded-full bg-cream text-ink" aria-label={social.label} role="img">
                  <SocialIcon id={social.id} className="size-3.5" />
                </span>
              ))}
            </div>
            <span className="inline-flex rotate-[1.5deg] items-center gap-1.5 rounded-full border-2 border-ink bg-gold px-3.5 py-2 font-display text-xs font-extrabold text-ink shadow-[3px_3px_0_0_#17203a]">
              <span className="size-1.5 animate-pulse rounded-full bg-flame" aria-hidden />
              Live now: challenge links
            </span>
          </div>

          <div className="mt-6 hidden justify-center gap-3 sm:flex">
            {[
              { label: "Unfurls with a graphic", value: "1200×630" },
              { label: "Challenge link length", value: `~${SAMPLE_CODE.length} chars` },
              { label: "Sign-up needed", value: "Zero" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-cream/20 bg-ink/25 px-4 py-2.5 text-center backdrop-blur-sm">
                <div className="font-display text-base font-extrabold text-cream">{item.value}</div>
                <div className="mt-0.5 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-cream/60">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
