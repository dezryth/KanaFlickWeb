"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Helpers for sharing a result card from the browser.
 *
 * The Web Share API is feature-detected only after mount so server HTML and
 * the first client render always match. Where the platform supports sharing
 * files, we preload the generated result PNG and hand over the image together
 * with the challenge URL; everywhere else we fall back to link-only native
 * share, copy link, direct download and social intent links.
 */

const imageCache = new Map<string, Promise<File | null>>();

/** Path to the generated 1200×630 result PNG for a share code. */
export function resultImagePath(code: string): string {
  return `/r/${encodeURIComponent(code)}/opengraph-image`;
}

/** Friendly download filename for a result image. */
export function resultImageFilename(code: string): string {
  return `kanaflick-${code.slice(0, 48)}.png`;
}

export function resultImageFilenameForGrade(grade: string, cpm: number): string {
  return `kanaflick-${grade.replace(/\+/g, "plus")}-${Math.round(cpm * 10)}.png`;
}

/** Fetches the generated result PNG as a File, deduplicated per code/filename. */
export function preloadResultImage(code: string, filename: string): Promise<File | null> {
  const key = `${code}:${filename}`;
  const cached = imageCache.get(key);
  if (cached) return cached;

  const request = fetch(resultImagePath(code), {
    credentials: "same-origin",
    headers: { Accept: "image/png,image/*;q=0.8" },
  })
    .then(async (response) => {
      if (!response.ok) return null;
      const blob = await response.blob();
      if (!blob.size || blob.type !== "image/png") return null;
      return new File([blob], filename, { type: blob.type });
    })
    .catch(() => null)
    .then((file) => {
      if (!file) imageCache.delete(key);
      return file;
    });

  if (imageCache.size >= 4) imageCache.delete(imageCache.keys().next().value!);
  imageCache.set(key, request);
  return request;
}

/** Hydration-safe hook that preloads the result PNG once the UI is mounted. */
export function usePreloadedResultImage(code: string, filename: string, enabled = true): File | null {
  const key = `${code}:${filename}`;
  const [loaded, setLoaded] = useState<{ key: string; file: File | null }>({ key: "", file: null });

  useEffect(() => {
    if (!enabled || !code) return;
    let alive = true;
    preloadResultImage(code, filename).then((next) => {
      if (alive) setLoaded({ key: `${code}:${filename}`, file: next });
    });
    return () => {
      alive = false;
    };
  }, [code, filename, enabled]);

  return enabled && loaded.key === key ? loaded.file : null;
}

export function hasNativeShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

const subscribeNoop = () => () => {};
const getServerEmpty = () => "";
const getServerFalse = () => false;
function getWindowOrigin(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

/**
 * Reads window.location.origin after hydration without a server/client render
 * mismatch (server and first client render see "", then React re-renders).
 */
export function useClientOrigin(): string {
  return useSyncExternalStore(subscribeNoop, getWindowOrigin, getServerEmpty);
}

/** Feature-detects navigator.share after hydration, avoiding SSR mismatches. */
export function useCanNativeShare(): boolean {
  return useSyncExternalStore(subscribeNoop, hasNativeShare, getServerFalse);
}

function canShareData(data: ShareData): boolean {
  if (!hasNativeShare() || typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare(data);
  } catch {
    return false;
  }
}

function isShareAbort(error: unknown): boolean {
  if (typeof DOMException !== "undefined" && error instanceof DOMException) {
    return error.name === "AbortError";
  }
  return error instanceof Error && error.name === "AbortError";
}

export type NativeShareOutcome = "shared" | "cancelled" | "unsupported" | "failed";

export interface NativeShareInput {
  title: string;
  text: string;
  url: string;
  /** Preloaded result-card PNG, shared when the platform accepts files. */
  file?: File | null;
}

/**
 * Attempts a native share. When file sharing is available the PNG is shared
 * alongside the challenge URL (as `url` where supported, or embedded in the
 * text for targets that drop URLs on file shares). Falls back to plain link
 * sharing and reports whether the caller should copy the link instead.
 */
export async function shareNativeResult({ title, text, url, file }: NativeShareInput): Promise<NativeShareOutcome> {
  if (!hasNativeShare()) return "unsupported";

  const attempts: ShareData[] = [];
  if (file) {
    // Preferred: image file plus the challenge URL as separate share fields.
    attempts.push({ title, text, url, files: [file] });
    // Some platforms accept files but ignore/drop sibling URLs — include it in text.
    attempts.push({ title, text: `${text}\n${url}`, files: [file] });
  }
  // Last native attempt: no file, just the link (never rejected by file limits).
  attempts.push({ title, text, url });

  for (const attempt of attempts) {
    if (attempt.files && !canShareData(attempt)) continue;
    try {
      await navigator.share(attempt);
      return "shared";
    } catch (error) {
      if (isShareAbort(error)) return "cancelled";
      // Try the next, less demanding variant.
    }
  }
  return "failed";
}
