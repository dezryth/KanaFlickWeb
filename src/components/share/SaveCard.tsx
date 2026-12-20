"use client";

import { useRef, type ReactNode } from "react";
import { usePwa } from "@/components/pwa/PwaProvider";

interface Props {
  href: string;
  download: string;
  className: string;
  children: ReactNode;
  file: File | null;
}

export function SaveCard({ href, download, className, children, file }: Props) {
  const { ready, platform, isStandalone } = usePwa();
  const dialog = useRef<HTMLDialogElement>(null);

  async function save() {
    // Never navigate a standalone iOS window to a raw PNG. Preview has no
    // browser Back button there. Share just the file to expose Save Image.
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
    dialog.current?.showModal();
  }

  if (ready && platform !== "ios" && !isStandalone) {
    return <a href={href} download={download} className={className} aria-label="Download result image" title="Save result image">{children}</a>;
  }
  return (
    <>
      <button type="button" onClick={save} className={className} aria-label="Save result image" title="Save result image">{children}</button>
      <dialog ref={dialog} aria-label="Save your card" className="m-auto max-h-[90dvh] w-[92vw] max-w-xl rounded-3xl border-2 border-ink bg-cream p-4 text-ink backdrop:bg-ink/70">
        <div className="mb-3 flex items-center justify-between">
          <strong>Save your card</strong>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => dialog.current?.close()}>Done</button>
        </div>
        {/* Keep the original PNG available to the native image context menu. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={href} alt="Your KanaFlick result card" width="1200" height="630" className="w-full rounded-xl select-auto" style={{ WebkitTouchCallout: "default" }} />
        <p className="mt-3 text-sm">Touch and hold the card to save it to Photos, then tap Done.</p>
      </dialog>
    </>
  );
}
