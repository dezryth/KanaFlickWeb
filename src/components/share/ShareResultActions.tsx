"use client";

import { SaveCard } from "@/components/share/SaveCard";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, Link2, Share2, Swords } from "lucide-react";
import { SocialIcon } from "@/components/share/SocialIcons";
import {
  resultImageFilename,
  resultImagePath,
  shareNativeResult,
  useCanNativeShare,
  useClientOrigin,
  usePreloadedResultImage,
} from "@/components/share/nativeShare";
import { copyText } from "@/lib/clipboard";
import { buildSocialTargets } from "@/lib/social";

interface ShareResultActionsProps {
  code: string;
  name: string;
  cpm: number;
  challengeHref: string;
  text: string;
  /** Server-rendered canonical URL; replaced with window.location on the client. */
  canonicalUrl: string;
  /** Optional extra class for the primary challenge button. */
  className?: string;
}

const ICON_BUTTON =
  "inline-flex size-11 items-center justify-center rounded-full border-2 border-cream/20 bg-cream/[0.06] text-cream transition hover:-translate-y-0.5 hover:border-gold hover:text-gold";

/**
 * Challenge + share controls used on a public `/r/[code]` result page.
 * Native share (with the preloaded result PNG where supported), social intents,
 * copy link and a direct image download are always available.
 */
export function ShareResultActions({ code, name, cpm, challengeHref, text, canonicalUrl, className = "" }: ShareResultActionsProps) {
  // Hydration-safe browser capabilities: same markup on the server and first
  // client render, then the live origin / share support update automatically.
  const origin = useClientOrigin();
  const canNativeShare = useCanNativeShare();
  const shareUrl = origin ? `${origin}/r/${code}` : canonicalUrl;
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  const imageHref = resultImagePath(code);
  const imageFilename = resultImageFilename(code);
  const shareImage = usePreloadedResultImage(code, imageFilename, canNativeShare);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const targets = useMemo(() => buildSocialTargets(shareUrl, text), [shareUrl, text]);

  const copy = async () => {
    const ok = await copyText(shareUrl);
    if (!ok) return;
    setCopied(true);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  const nativeShare = async () => {
    // Keep the gesture active on iOS even on a slow connection.
    const file = shareImage;
    const outcome = await shareNativeResult({
      title: `${name} hit ${cpm.toFixed(1)} CPM on KanaFlick`,
      text,
      url: shareUrl,
      file,
    });
    if (outcome === "failed" || outcome === "unsupported") await copy();
  };

  return (
    <div className={className}>
      <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        <Link href={challengeHref} className="btn btn-gold btn-lg">
          <Swords className="size-5" aria-hidden />
          {challengeHref.includes("?ghost=") ? `Race ${name}’s ghost` : `Beat ${name}'s ${cpm.toFixed(1)} CPM`}
        </Link>
        <button type="button" onClick={copy} className="btn btn-lg border-cream/25 bg-cream/[0.06] text-cream shadow-none hover:border-gold hover:text-gold">
          {copied ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />}
          {copied ? "Link copied!" : "Copy challenge link"}
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {canNativeShare ? (
          <button type="button" onClick={nativeShare} className={ICON_BUTTON} aria-label="Share this result" title="Share">
            <Share2 className="size-[18px]" aria-hidden />
          </button>
        ) : null}
        {targets.map((target) => (
          <a
            key={target.id}
            href={target.href}
            target="_blank"
            rel="noopener noreferrer"
            className={ICON_BUTTON}
            aria-label={target.label}
            title={target.label}
          >
            <SocialIcon id={target.id} className="size-[17px]" />
          </a>
        ))}
        <SaveCard file={shareImage} href={imageHref} download={imageFilename} className={ICON_BUTTON}>
          <Download className="size-[18px]" aria-hidden />
        </SaveCard>
        <span className="ml-1 inline-flex items-center gap-1.5 font-mono text-xs text-cream/45">
          <Link2 className="size-3.5" aria-hidden />
          /r/{code}
        </span>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {copied ? "Challenge link copied to clipboard" : ""}
      </p>
    </div>
  );
}
