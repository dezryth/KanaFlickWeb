import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, House, WifiOff } from "lucide-react";
import { Logo } from "@/components/site/Logo";

export const metadata: Metadata = {
  title: "You're offline",
  description: "KanaFlick works offline once it has been opened. Reconnect to load uncached pages.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-paper">
      <div className="sunburst pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <header className="site-container relative flex h-[68px] items-center">
        <Logo />
      </header>
      <main id="main" className="site-container relative flex flex-1 items-center justify-center py-12">
        <div className="panel w-full max-w-xl p-7 text-center sm:p-10">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl border-2 border-ink bg-gold text-ink shadow-[4px_4px_0_0_#17203a]">
            <WifiOff className="size-7" aria-hidden />
          </span>
          <p className="kicker mt-6 text-flame">Offline mode</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-[-0.04em] text-ink sm:text-5xl">
            You&apos;re off the grid.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[1.02rem] leading-relaxed text-muted">
            This page hasn&apos;t been saved on your device yet. If you&apos;ve already opened KanaFlick while online,
            the game and the 8,337-word dictionary should still work.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/play?mode=ranked" className="btn btn-primary">
              Open the game
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/" className="btn btn-outline">
              <House className="size-4" aria-hidden />
              Home
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted">Reconnect to the internet, then pull to refresh to load everything else.</p>
        </div>
      </main>
    </div>
  );
}
