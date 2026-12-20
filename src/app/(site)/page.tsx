import type { Metadata } from "next";
import { CompeteSection } from "@/components/landing/CompeteSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { FinalCta } from "@/components/landing/FinalCta";
import { FlickLab } from "@/components/landing/FlickLab";
import { Hero } from "@/components/landing/Hero";
import { InstallSection } from "@/components/landing/InstallSection";
import { KanaMarquee } from "@/components/landing/KanaMarquee";
import { ModesBento } from "@/components/landing/ModesBento";
import { RankSimulator } from "@/components/rank/RankSimulator";
import { OG_IMAGE, TWITTER_IMAGE } from "@/lib/seo";

const description =
  "Practice Japanese kana with your own 10-key flick keyboard, race a 60-kana ranked sprint, earn S rank, and challenge friends with shareable result cards. Free, offline-ready, no sign-up.";

export const metadata: Metadata = {
  title: { absolute: "KanaFlick — Type kana. Chase the sun." },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "KanaFlick",
    locale: "en_US",
    url: "/",
    images: [OG_IMAGE],
    title: "KanaFlick — Type kana. Chase the sun.",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "KanaFlick — Type kana. Chase the sun.",
    description,
    images: [TWITTER_IMAGE],
  },
};

function RankPreview() {
  return (
    <section id="ranks-preview" className="relative py-12 md:py-20">
      <div className="site-container">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <span className="size-2 rounded-full bg-gold" aria-hidden />
              Know your pace
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.2rem,4.8vw,3.9rem)] font-extrabold leading-[0.95] tracking-[-0.045em] text-ink">
              How fast is{" "}
              <span className="font-serif text-[1.1em] font-normal italic text-flame">S rank?</span>
            </h2>
          </div>
          <p className="max-w-sm text-[1.02rem] leading-relaxed text-muted md:pb-1">
            S rank means finishing 60 kana in 27.7 seconds or less. Slide the pace to find your next target.
          </p>
        </div>
        <RankSimulator showCta />
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <KanaMarquee />
      <ModesBento />
      <RankPreview />
      <FlickLab />
      <CompeteSection />
      <InstallSection />
      <FaqSection />
      <FinalCta />
    </>
  );
}
