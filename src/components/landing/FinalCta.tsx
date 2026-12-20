import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";

export function FinalCta() {
  return (
    <section className="relative pb-20 pt-4 md:pb-28">
      <div className="site-container">
        <div className="relative overflow-hidden rounded-[38px] border-2 border-ink bg-gold px-6 py-14 text-center shadow-[10px_10px_0_0_#17203a] sm:px-10 sm:py-16 md:py-20">
          <div
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{
              background: "repeating-conic-gradient(from 0deg at 50% 112%, rgba(255,249,238,0.65) 0deg 7deg, transparent 7deg 14deg)",
              WebkitMaskImage: "radial-gradient(circle at 50% 112%, #000 0%, transparent 70%)",
              maskImage: "radial-gradient(circle at 50% 112%, #000 0%, transparent 70%)",
            }}
            aria-hidden
          />
          <span className="pointer-events-none absolute -left-10 top-1/2 hidden -translate-y-1/2 select-none font-jp text-[13rem] font-black leading-none text-ink/[0.06] lg:block" aria-hidden>
            あ
          </span>
          <span className="pointer-events-none absolute -right-8 top-1/2 hidden -translate-y-1/2 select-none font-jp text-[13rem] font-black leading-none text-ink/[0.06] lg:block" aria-hidden>
            ん
          </span>
          <span className="pointer-events-none absolute right-[12%] top-8 hidden size-16 rotate-12 rounded-full border-2 border-ink bg-flame lg:block" aria-hidden />
          <span className="pointer-events-none absolute bottom-10 left-[13%] hidden size-10 -rotate-12 rounded-2xl border-2 border-ink bg-cream shadow-[3px_3px_0_0_#17203a] lg:block" aria-hidden>
            <span className="grid size-full place-items-center font-jp text-lg font-black text-ink">★</span>
          </span>

          <div className="relative mx-auto max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-cream px-4 py-1.5 font-display text-[0.68rem] font-bold uppercase tracking-[0.18em] text-ink">
              <span className="size-2 rounded-full bg-flame" aria-hidden />
              60 kana · one run · zero excuses
            </p>
            <h2 className="mt-5 font-display text-[clamp(2.45rem,6.2vw,4.8rem)] font-extrabold leading-[0.92] tracking-[-0.05em] text-ink">
              <span className="block">Your sunrise is</span>
              <span className="block">
                <span className="font-serif text-[1.08em] font-normal italic text-flame">60 kana</span> away.
              </span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-[1.04rem] leading-relaxed text-ink/75">
              No account, no download, no warm-up required. Take one ranked run, meet your rank, and find out who you can
              challenge with the result.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/play?mode=ranked" className="btn btn-primary btn-lg">
                Play for free
                <ArrowRight className="size-5" aria-hidden />
              </Link>
              <Link href="#flick-pad" className="btn btn-lg border-ink bg-cream text-ink shadow-[4px_4px_0_0_#17203a] hover:shadow-[6px_6px_0_0_#17203a]">
                <Play className="size-4 fill-current" aria-hidden />
                Try a flick
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-2 gap-y-2" aria-label="Rank ladder">
              {["F", "D", "D+", "C", "C+", "B", "B+", "A", "A+", "S"].map((grade, index, arr) => (
                <span key={grade} className="flex items-center gap-2">
                  <span
                    className={`grid h-8 min-w-8 place-items-center rounded-lg border-2 border-ink px-2 font-display text-xs font-extrabold ${
                      grade === "S" ? "bg-flame text-cream shadow-[2px_2px_0_0_#17203a]" : "bg-cream/70 text-ink/75"
                    }`}
                  >
                    {grade}
                  </span>
                  {index < arr.length - 1 ? <span className="h-px w-2.5 bg-ink/25" aria-hidden /> : null}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
