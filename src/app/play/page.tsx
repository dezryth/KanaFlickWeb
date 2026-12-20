import type { Metadata } from "next";
import { PlayApp } from "@/components/play/PlayApp";
import { resolveShare } from "@/server/replays";
import { notFound } from "next/navigation";
import { parseRival } from "@/lib/share";
import { OG_IMAGE, TWITTER_IMAGE } from "@/lib/seo";

const description =
  "Play KanaFlick: race the 60-kana sprint with your Japanese flick keyboard or IME, earn a rank, post your score to the leaderboard, and challenge friends with your result card.";

export const metadata: Metadata = {
  title: "Play",
  description,
  alternates: { canonical: "/play" },
  openGraph: {
    title: "Play KanaFlick",
    description,
    url: "/play",
    images: [OG_IMAGE],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Play KanaFlick",
    description,
    images: [TWITTER_IMAGE],
  },
};

interface PlayPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PlayPage({ searchParams }: PlayPageProps) {
  const params = await searchParams;
  const ghost = typeof params.ghost === "string" ? params.ghost : null;
  const replay = ghost ? await resolveShare(ghost) : null;
  if (ghost && !replay?.ghost) notFound();
  const rival = replay?.ghost ? { name: replay.name, cpm: replay.cpm, ghost: replay.ghost } : parseRival(params.vs, params.name);

  const key = rival ? `${rival.cpm}:${rival.name}` : "solo";
  return <PlayApp key={ghost ?? key} rival={rival} />;
}
