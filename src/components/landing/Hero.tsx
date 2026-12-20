import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Play, Sparkles } from "lucide-react";

function HeroStage() {
  return (
    <div className="relative mx-auto h-[480px] w-full max-w-[570px] sm:h-[560px] lg:h-[590px]" aria-label="KanaFlick game preview">
      {/* Warm halo behind the art */}
      <div className="absolute left-1/2 top-1/2 size-[112%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/35 blur-2xl" aria-hidden />
      <div
        className="absolute inset-0 animate-sun-spin opacity-70"
        style={{
          background: "repeating-conic-gradient(from 0deg at 58% 44%, rgba(255,184,77,0.35) 0deg 5deg, transparent 5deg 10deg)",
          WebkitMaskImage: "radial-gradient(circle at 58% 44%, #000 0%, transparent 67%)",
          maskImage: "radial-gradient(circle at 58% 44%, #000 0%, transparent 67%)",
        }}
        aria-hidden
      />

      {/* Decorative outlined kana */}
      <span className="pointer-events-none absolute -left-6 top-6 hidden select-none font-jp text-[8rem] font-black leading-none text-transparent [-webkit-text-stroke:2px_rgba(23,32,58,0.12)] sm:block" aria-hidden>
        あ
      </span>

      {/* Sunset illustration */}
      <div className="absolute left-[7%] top-[5%] z-10 h-[88%] w-[80%] rotate-[1.4deg] overflow-hidden rounded-[2.4rem] border-2 border-ink bg-ink shadow-[10px_10px_0_0_#17203a]">
        <Image
          src="/assets/sunset.jpg"
          alt="A woodblock-style sunset over a Japanese town with a pagoda"
          fill
          priority
          sizes="(max-width: 1024px) 80vw, 460px"
          className="object-cover object-[52%_55%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/5 to-ink/15" aria-hidden />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-5">
          <span className="rounded-full border border-cream/25 bg-ink/55 px-3 py-1.5 font-display text-[0.65rem] font-bold uppercase tracking-[0.18em] text-cream backdrop-blur-sm">
            夕焼けの町 · Sunset town
          </span>
        </div>
        <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3">
          <div>
            <p className="font-display text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold">Today&apos;s route</p>
            <p className="mt-1.5 font-serif text-[1.75rem] italic leading-none text-cream">Sixty kana to sunrise.</p>
          </div>
          <span className="vertical-jp shrink-0 rounded-full border border-cream/25 bg-ink/45 px-2 py-3 font-jp text-[0.78rem] font-bold text-cream/90 backdrop-blur-sm" aria-hidden>
            かなを、打て。
          </span>
        </div>
      </div>

      {/* Hanko seal */}
      <div className="absolute left-[0%] top-[10%] z-20 grid size-[4.4rem] -rotate-[9deg] place-items-center rounded-2xl border-2 border-ink bg-flame text-cream shadow-[4px_4px_0_0_#17203a] sm:size-[4.9rem]" aria-hidden>
        <span className="font-jp text-lg font-black leading-none">かな</span>
        <span className="absolute bottom-1.5 font-display text-[0.5rem] font-bold uppercase tracking-[0.2em] text-cream/80">flick</span>
      </div>

      {/* Floating ranked score card */}
      <div className="absolute right-0 top-[1%] z-30 w-[186px] rotate-[4deg] rounded-[22px] border-2 border-ink bg-cream p-3.5 shadow-[6px_6px_0_0_#17203a] sm:w-[218px] sm:p-4 animate-float">
        <div className="flex items-center justify-between">
          <span className="font-display text-[0.6rem] font-bold uppercase tracking-[0.18em] text-ink/55">Ranked sprint</span>
          <span className="inline-flex items-center gap-1 text-[0.6rem] font-bold uppercase tracking-wider text-flame">
            <span className="size-1.5 animate-pulse rounded-full bg-flame" aria-hidden />
            live
          </span>
        </div>
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div>
            <div className="font-display text-[2.5rem] font-extrabold leading-[0.85] tracking-[-0.055em] text-ink sm:text-[2.9rem]">128.4</div>
            <div className="mt-1.5 whitespace-nowrap font-display text-[0.6rem] font-bold uppercase tracking-[0.12em] text-ink/55 sm:text-[0.68rem] sm:tracking-[0.15em]">kana / minute</div>
          </div>
          <span className="grid size-[3.1rem] -rotate-6 place-items-center rounded-2xl border-2 border-ink bg-gold font-display text-2xl font-extrabold text-ink shadow-[3px_3px_0_0_#17203a] sm:size-[3.5rem] sm:text-[1.7rem]">
            A+
          </span>
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-[0.62rem] font-bold uppercase tracking-wider text-ink/50">
            <span>60 kana</span>
            <span>28.0s</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full border border-ink/20 bg-ink/10">
            <div className="h-full w-full rounded-full bg-flame" />
          </div>
        </div>
      </div>

      {/* Floating word card */}
      <div className="absolute bottom-[1%] left-0 z-40 w-[232px] -rotate-[3deg] rounded-[24px] border-2 border-ink bg-ink p-4 text-cream shadow-[6px_6px_0_0_#bb402a] sm:w-[268px] sm:p-4.5 animate-float-slow">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-display text-[0.6rem] font-bold uppercase tracking-[0.18em] text-gold">
            <Sparkles className="size-3" aria-hidden /> Now typing
          </span>
          <span className="font-jp text-[0.62rem] font-bold text-cream/45">03 / 60</span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <span className="font-jp text-[2.7rem] font-black leading-none text-cream">光</span>
          <div className="flex gap-1.5">
            {[
              { char: "ひ", state: "done" },
              { char: "か", state: "done" },
              { char: "り", state: "next" },
            ].map((cell) => (
              <span
                key={cell.char}
                className={`grid size-9 place-items-center rounded-xl border font-jp text-lg font-black leading-none ${
                  cell.state === "done"
                    ? "border-gold bg-gold text-ink"
                    : "animate-cursor border-gold/70 bg-cream/5 text-cream"
                }`}
              >
                {cell.char}
              </span>
            ))}
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p className="text-[0.8rem] text-cream/65">light · hope</p>
          <span className="rounded-full border border-cream/15 px-2 py-1 font-jp text-[0.65rem] font-bold text-gold">つぎ → そら</span>
        </div>
      </div>

      {/* Small floating fact */}
      <div className="absolute bottom-[16%] right-0 z-20 hidden rotate-[-2deg] items-center gap-2 rounded-full border-2 border-ink bg-gold px-3.5 py-2 font-display text-xs font-bold text-ink shadow-[3px_3px_0_0_#17203a] sm:flex">
        <span className="font-jp text-sm font-black" aria-hidden>あ</span>
        8,337 real words
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-12 pt-8 sm:pt-12 lg:pb-20 lg:pt-16">
      <div className="sunburst pointer-events-none absolute inset-0 opacity-80" aria-hidden />
      <div className="grid-paper pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,#000,transparent_78%)]" aria-hidden />
      <div className="site-container relative grid items-center gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8">
        <div className="animate-rise">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="eyebrow">
              <span className="size-2 rounded-full bg-flame" aria-hidden />
              The 10-key kana typing game
            </span>
            <span className="font-jp text-xs font-bold tracking-[0.14em] text-ink/55">かなフリック</span>
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.85rem,8vw,5.25rem)] font-extrabold leading-[0.9] tracking-[-0.055em] text-ink lg:text-[clamp(3.3rem,5.7vw,5.25rem)]">
            <span className="block">Flick kana.</span>
            <span className="block whitespace-nowrap">
              Chase the{" "}
              <span className="relative inline-block font-serif text-[1.1em] font-normal italic leading-[0.8] tracking-[-0.025em] text-flame">
                sun.
                <svg className="absolute -bottom-2 left-0 h-3 w-full overflow-visible text-gold" viewBox="0 0 220 14" fill="none" preserveAspectRatio="none" aria-hidden>
                  <path d="M3 9.5C42 3.5 104 2 217 7.5" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>
            </span>
          </h1>

          <p className="mt-7 max-w-[33rem] text-[1.05rem] leading-relaxed text-ink/75 sm:text-[1.14rem]">
            <strong className="font-bold text-ink">Why learn 10-key typing?</strong> Type <span lang="ja" className="font-jp font-bold text-flame">さかな</span> (fish) in three taps instead of six keystrokes for the romaji <em>sakana</em>. A tap or flick enters a kana directly. With practice, that can make Japanese faster to type on your phone.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/play?mode=ranked" className="btn btn-primary btn-lg">
              Play for free
              <ArrowRight className="size-5" aria-hidden />
            </Link>
            <Link href="#flick-pad" className="btn btn-outline btn-lg">
              <Play className="size-4 fill-current" aria-hidden />
              See how flicks work
            </Link>
          </div>

          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-ink/70">
            {["No sign-up", "Your flick keyboard or IME", "Works offline"].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <span className="grid size-4.5 place-items-center rounded-full bg-moss text-cream">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t-2 border-ink/10 pt-5">
            {[
              { value: "8,337", label: "real kana words" },
              { value: "60", label: "kana per ranked sprint" },
              { value: "10", label: "ranks from F to S" },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd className="font-display text-[1.85rem] font-extrabold leading-none tracking-[-0.04em] text-ink sm:text-[2.1rem]">
                  {stat.value}
                </dd>
                <p className="mt-1.5 text-[0.78rem] font-medium leading-snug text-ink/55" aria-hidden>
                  {stat.label}
                </p>
              </div>
            ))}
          </dl>
        </div>

        <HeroStage />
      </div>
    </section>
  );
}
