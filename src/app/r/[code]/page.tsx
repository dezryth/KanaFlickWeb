import { resolveShare } from "@/server/replays";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { ShareCardArt } from "@/components/share/ShareCardArt";
import { ShareResultActions } from "@/components/share/ShareResultActions";
import { formatCpm } from "@/lib/ranks";
import { buildShareText, cardRankLine, challengeHref, sharePath } from "@/lib/share";

interface SharePageProps {
  params: Promise<{ code: string }>;
}

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kanaflick.com").replace(/\/$/, "");

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
  const { code } = await params;
  const payload = await resolveShare(code);
  if (!payload) {
    return {
      title: "Result card not found",
      description: "This KanaFlick result link is invalid or incomplete. Start a free 60-kana sprint to make your own.",
      robots: { index: false, follow: false },
    };
  }

  const pageUrl = `${siteUrl}${sharePath(code)}`;
  const ogImageUrl = `${pageUrl}/opengraph-image`;
  const twitterImageUrl = `${pageUrl}/twitter-image`;
  const title = `${payload.name} hit ${payload.grade} rank — ${formatCpm(payload.cpm)} CPM`;
  const socialTitle = payload.ghost ? `Race ${payload.name}’s ghost · ${payload.kana} kana in ${(payload.ghost.finish / 1000).toFixed(3)}s` : `${title} on KanaFlick`;
  const description = `${payload.name} typed ${payload.kana} kana in ${payload.seconds.toFixed(1)}s — ${formatCpm(payload.cpm)} CPM in the free 60-kana KanaFlick sprint. Think you can flick faster? Play for free and beat their score.`;
  const ranks = payload.ranks ? ` ${cardRankLine(payload.ranks)} as of ${payload.date} UTC.` : "";
  const imageAlt = `${payload.name}'s KanaFlick result card: Grade ${payload.grade}, ${formatCpm(payload.cpm)} CPM in ${payload.seconds.toFixed(1)}s.${ranks} Think you can flick faster?`;

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      type: "website",
      siteName: "KanaFlick",
      locale: "en_US",
      url: pageUrl,
      title: socialTitle,
      description,
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          type: "image/png",
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [
        {
          url: twitterImageUrl,
          secureUrl: twitterImageUrl,
          type: "image/png",
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
  };
}

export default async function SharePage({ params }: SharePageProps) {
  const { code } = await params;
  const payload = await resolveShare(code);
  if (!payload) notFound();

  const grade = payload.grade;
  const text = buildShareText(payload);
  const challenge = payload.ghost ? `/play?ghost=${code}` : challengeHref({ name: payload.name, cpm: payload.cpm });
  const canonicalUrl = `${siteUrl}${sharePath(code)}`;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-night text-cream">
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background: "repeating-conic-gradient(from 0deg at 90% 10%, rgba(255,210,139,0.14) 0deg 7deg, transparent 7deg 14deg)",
          WebkitMaskImage: "radial-gradient(circle at 90% 10%, #000 0%, transparent 64%)",
          maskImage: "radial-gradient(circle at 90% 10%, #000 0%, transparent 64%)",
        }}
        aria-hidden
      />
      <div className="pointer-events-none absolute -left-24 top-1/3 size-[380px] rounded-full border-[38px] border-flame/20" aria-hidden />
      <span className="pointer-events-none absolute -bottom-24 -right-10 select-none font-jp text-[17rem] font-black leading-none text-cream/[0.035]" aria-hidden>
        光
      </span>

      <header className="site-container relative flex h-[72px] items-center justify-between">
        <Logo tone="cream" />
        <Link href="/play?mode=ranked" className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 px-4 py-2 font-display text-sm font-bold text-cream transition hover:border-gold hover:text-gold">
          Take the free sprint
          <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </header>

      <main id="main" className="site-container relative flex flex-1 flex-col items-center pb-16 pt-6 sm:pt-10">
        <div className="max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1.5 font-display text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold">
            <Sparkles className="size-3.5" aria-hidden />
            60-kana sprint · Free to play
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.4rem,5.6vw,4.4rem)] font-extrabold leading-[0.93] tracking-[-0.05em] text-cream">
            {payload.name} hit {grade} rank.
            <br />
            Can you flick{" "}
            <span className="font-serif text-[1.1em] font-normal italic text-gold">faster?</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[1.02rem] leading-relaxed text-cream/70">
            {payload.name} typed {payload.kana} kana in {payload.seconds.toFixed(1)} seconds — that&apos;s{" "}
            {formatCpm(payload.cpm)} kana per minute. {payload.ghost ? "Race their ghost on the same words, kana by kana." : "Take the free sprint and see if you can beat it."} No
            sign-up needed.
          </p>
        </div>

        <div className="mt-9 w-full max-w-3xl">
          <ShareCardArt
            ranks={payload.ranks}
            date={payload.date}
            name={payload.name}
            cpm={payload.cpm}
            grade={grade}
            seconds={payload.seconds}
            kana={payload.kana}
            words={payload.words}
            className="shadow-[10px_10px_0_0_#ffd28b]"
          />
        </div>

        <ShareResultActions
          className="mt-9 w-full max-w-3xl text-center"
          code={code}
          name={payload.name}
          cpm={payload.cpm}
          challengeHref={challenge}
          text={text}
          canonicalUrl={canonicalUrl}
        />

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-cream/50">
          <Link href="/" className="inline-flex items-center gap-1.5 transition hover:text-cream">
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to KanaFlick
          </Link>
          <span className="hidden size-1 rounded-full bg-cream/25 sm:inline" aria-hidden />
          <Link href="/play?mode=ranked" className="transition hover:text-cream">
            Take the free 60-kana sprint
          </Link>
          <span className="hidden size-1 rounded-full bg-cream/25 sm:inline" aria-hidden />
          <span>No sign-up needed</span>
        </div>
      </main>
    </div>
  );
}
