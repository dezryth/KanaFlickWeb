"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { usePwa } from "./PwaProvider";

interface InstallTriggerProps {
  className?: string;
  children: ReactNode;
  /** Where to send people when the browser cannot show its install prompt. */
  fallbackHref?: string;
  ariaLabel?: string;
}

/**
 * If the browser has offered an install prompt, trigger it. Otherwise send the
 * visitor to the illustrated install guide instead of a dead-end button.
 */
export function InstallTrigger({ className, children, fallbackHref = "/install", ariaLabel }: InstallTriggerProps) {
  const { canInstall, install } = usePwa();
  const router = useRouter();

  if (!canInstall) {
    return (
      <Link href={fallbackHref} className={className} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      onClick={async () => {
        const outcome = await install();
        if (outcome === "unavailable") router.push(fallbackHref);
      }}
    >
      {children}
    </button>
  );
}
