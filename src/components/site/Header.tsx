"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Download, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { InstallTrigger } from "@/components/pwa/InstallTrigger";

const NAV_LINKS = [
  { href: "/play", label: "Play", match: "/play" },
  { href: "/play#leaderboard", label: "Leaderboard", match: null },
  { href: "/ranks", label: "Ranks", match: "/ranks" },
  { href: "/#compete", label: "Compete", match: null },
  { href: "/install", label: "Install", match: "/install" },
  { href: "/#faq", label: "FAQ", match: null },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink/10 bg-paper/85 backdrop-blur-xl">
      <div className="site-container flex h-[68px] items-center justify-between gap-4">
        <Logo size="md" withJapanese />

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = link.match !== null && (pathname === link.match || (link.match !== "/" && pathname.startsWith(`${link.match}/`)));
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-full px-4 py-2 font-display text-[0.95rem] font-semibold transition-colors ${
                  active ? "text-flame" : "text-ink/75 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                {link.label}
                {active ? <span className="absolute inset-x-4 -bottom-0.5 h-[3px] rounded-full bg-flame" aria-hidden /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <InstallTrigger
            className="hidden size-10 items-center justify-center rounded-full border-2 border-ink/15 bg-cream text-ink transition hover:border-ink sm:inline-flex"
            ariaLabel="Install KanaFlick"
          >
            <Download className="size-[18px]" aria-hidden />
          </InstallTrigger>
          <Link href="/play?mode=ranked" className="btn btn-primary btn-sm hidden sm:inline-flex">
            Play ranked
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border-2 border-ink bg-cream text-ink lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {open ? (
        // Backdrop blur makes the header the containing block for fixed children.
        // Anchor below it and size the scroll area to Safari’s visible viewport.
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full z-50 h-[calc(100dvh-68px)] overflow-y-auto overscroll-contain border-t-2 border-ink/10 bg-paper px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-4 lg:hidden"
        >
          <nav aria-label="Mobile" className="mx-auto flex max-w-lg flex-col gap-1.5">
            {NAV_LINKS.map((link, index) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-2xl border-2 border-ink/10 bg-cream px-5 py-4 font-display text-xl font-bold text-ink shadow-[3px_3px_0_0_rgba(23,32,58,0.12)]"
              >
                <span>
                  <span className="mr-3 font-jp text-xs font-bold text-flame">{String(index + 1).padStart(2, "0")}</span>
                  {link.label}
                </span>
                <ArrowRight className="size-5 text-flame" aria-hidden />
              </Link>
            ))}
            <Link href="/play?mode=ranked" onClick={() => setOpen(false)} className="btn btn-primary btn-lg mt-4 w-full">
              Play for free
              <ArrowRight className="size-5" aria-hidden />
            </Link>
            <Link href="/install" onClick={() => setOpen(false)} className="btn btn-outline mt-1 w-full">
              <Download className="size-4" aria-hidden />
              Install the app
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
