"use client";

import { useEffect, type ReactNode } from "react";

// Safari pans the visual viewport when the keyboard opens without resizing
// the layout viewport. Recheck after focus, keyboard transitions and new words.
export default function PlayLayout({ children }: { children: ReactNode }) {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const focused = document.activeElement?.matches(".ime-capture");
        const compact = focused && viewport.height < 580 && viewport.scale === 1;
        document.body.classList.toggle("keyboard-open", !!compact);
        if (!compact) return;
        const prompt = document.querySelector(".game-word-content");
        if (!prompt) return;
        const rect = prompt.getBoundingClientRect();
        const bottom = viewport.offsetTop + viewport.height - 12;
        const top = viewport.offsetTop + 56;
        const delta = rect.bottom > bottom ? rect.bottom - bottom : Math.min(0, rect.top - top);
        if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: "instant" });
      });
    };
    const observer = new MutationObserver((records) => {
      if (records.some(({ target }) => target instanceof Element && target.closest(".game-word-content"))) update();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
      document.body.classList.remove("keyboard-open");
    };
  }, []);
  return children;
}
