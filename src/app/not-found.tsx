import Link from "next/link";
import { ArrowRight, House } from "lucide-react";
import { Logo } from "@/components/site/Logo";

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-paper">
      <div className="sunburst pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 -left-16 select-none font-jp text-[19rem] font-black leading-none text-flame/[0.07]" aria-hidden>
        あ
      </div>
      <header className="site-container relative flex h-[68px] items-center">
        <Logo />
      </header>
      <main id="main" className="site-container relative flex flex-1 items-center justify-center py-12">
        <div className="panel relative w-full max-w-2xl p-7 text-center sm:p-12">
          <p className="font-jp text-6xl font-black text-flame" aria-hidden>
            あれ？
          </p>
          <p className="kicker mt-5 text-flame">404 · Page not found</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-[-0.04em] text-ink sm:text-5xl">
            This page got flicked away.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[1.02rem] leading-relaxed text-muted">
            The link may be mistyped, or the result card may have been cut short when it was copied. The kana are still
            waiting for you, though.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/play?mode=ranked" className="btn btn-primary">
              Start a ranked run
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/" className="btn btn-outline">
              <House className="size-4" aria-hidden />
              Back home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
