import Link from "next/link";
import { ArrowUpRight, Heart } from "lucide-react";
import { encodeShareCode, SAMPLE_RESULT } from "@/lib/share";
import { Logo } from "./Logo";

const SAMPLE_HREF = `/r/${encodeShareCode(SAMPLE_RESULT)}`;

const COLUMNS = [
  {
    title: "Play",
    links: [
      { href: "/play?mode=ranked", label: "Ranked sprint" },
      { href: "/ranks", label: "How ranks work" },
      { href: "/#compete", label: "Challenge a friend" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/#flick-pad", label: "Keyboard & flick guide" },
      { href: "/install#keyboard", label: "Japanese keyboard setup" },
      { href: "/#faq", label: "FAQ" },
      { href: SAMPLE_HREF, label: "Sample result card" },
    ],
  },
  {
    title: "Get the app",
    links: [
      { href: "/install#install-tab-ios", label: "Install on iPhone" },
      { href: "/install#install-tab-android", label: "Install on Android" },
      { href: "/install#install-tab-desktop", label: "Install on desktop" },
      { href: "/offline", label: "Offline mode" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t-2 border-ink bg-ink text-cream">
      <div className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full border-[36px] border-flame/25" aria-hidden />
      <div className="site-container relative py-14 md:py-16">
        <div className="grid gap-10 md:grid-cols-[1.2fr_2fr]">
          <div className="max-w-sm">
            <Logo size="lg" tone="cream" />
            <p className="mt-5 text-[0.98rem] leading-relaxed text-cream/70">
              The 10-key kana typing game for Japanese learners. Warm up, race the 60-kana sprint, and see how fast your
              thumbs can really fly.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-cream/15 px-3.5 py-1.5 font-jp text-sm text-gold">
              <span aria-hidden>あ</span> 一文字ずつ、上手に。
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold">{column.title}</h2>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={`${column.title}-${link.label}`}>
                      <Link href={link.href} className="inline-flex items-center gap-1 text-[0.95rem] text-cream/75 transition-colors hover:text-cream">
                        {link.label}
                        <ArrowUpRight className="size-3.5 opacity-50" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-cream/10 pt-6 text-sm text-cream/55 sm:flex-row sm:items-center sm:justify-between">
          <a href="https://github.com/dezryth/kanaflickweb" className="font-bold text-cream hover:underline">Contribute on GitHub ↗</a>
          <p>© {new Date().getFullYear()} KanaFlick. All kana reserved.</p>
          <p className="inline-flex items-center gap-1.5">
            Developed by <a className="text-cream underline underline-offset-4" href="https://scottrchristian.com">Scott R. Christian</a> <Heart className="size-3.5 fill-flame text-flame" aria-hidden />
          </p>
        </div>
      </div>
    </footer>
  );
}
