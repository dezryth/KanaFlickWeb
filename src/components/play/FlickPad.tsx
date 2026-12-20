"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Delete } from "lucide-react";
import {
  describeKey,
  FLICK_KEYS,
  kanaForKey,
  keyForFlick,
  type Direction,
  type FlickDirection,
  type FlickKeyDef,
  type KeypadKey,
} from "@/lib/keypad";

interface FlickPadProps {
  onKey: (key: KeypadKey) => void;
  disabled?: boolean;
  /** Tighter key heights for the landing-page sandbox. */
  compact?: boolean;
  className?: string;
}

interface ActiveKey {
  id: string;
  dir: Direction | null;
}

const FLICK_THRESHOLD = 14;

function directionFromDelta(dx: number, dy: number): Direction | null {
  const distance = Math.hypot(dx, dy);
  if (distance < FLICK_THRESHOLD) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "up" : "down";
}

/**
 *
 * Works with touch, mouse drag, and keyboard:
 *  - pointer: press a key, flick in a direction, release
 *  - keyboard: focus a key; Enter/Space types the centre kana, arrow keys flick
 */
export function FlickPad({ onKey, disabled = false, compact = false, className = "" }: FlickPadProps) {
  const [active, setActive] = useState<ActiveKey | null>(null);
  const drag = useRef<{ pointerId: number; key: FlickKeyDef; x: number; y: number } | null>(null);

  const commit = (key: FlickKeyDef, dir: Direction) => {
    if (disabled) return;
    onKey(keyForFlick(key, dir));
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>, key: FlickKeyDef) => {
    if (disabled) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    drag.current = { pointerId: event.pointerId, key, x: event.clientX, y: event.clientY };
    setActive({ id: key.id, dir: null });
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>, key: FlickKeyDef) => {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const dir = key.kind === "kana" ? directionFromDelta(event.clientX - start.x, event.clientY - start.y) : null;
    setActive((current) => {
      if (current && current.id === key.id && current.dir === dir) return current;
      return { id: key.id, dir };
    });
  };

  const finishPointer = (event: PointerEvent<HTMLButtonElement>, key: FlickKeyDef, cancelled: boolean) => {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    drag.current = null;
    setActive(null);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture can already be released by the browser.
    }
    if (cancelled) return;
    const dir = key.kind === "kana" ? (directionFromDelta(event.clientX - start.x, event.clientY - start.y) ?? "tap") : "tap";
    commit(key, dir);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, key: FlickKeyDef) => {
    if (disabled || key.kind !== "kana") return;
    const map: Record<string, FlickDirection> = { ArrowLeft: "left", ArrowUp: "up", ArrowRight: "right", ArrowDown: "down" };
    const dir = map[event.key];
    if (!dir) return;
    event.preventDefault();
    setActive({ id: key.id, dir });
    commit(key, dir);
    window.setTimeout(() => setActive((current) => (current?.id === key.id ? null : current)), 140);
  };

  const keyHeight = compact ? "h-[4.05rem] sm:h-[4.4rem]" : "h-[clamp(3.6rem,7.9dvh,5.2rem)]";
  const centerSize = compact
    ? "text-[clamp(1.45rem,3.2dvh,1.85rem)]"
    : "text-[clamp(1.55rem,3.8dvh,2.1rem)]";

  return (
    <div role="group" aria-label="10-key flick typing demo" className={`select-none ${className}`}>
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {FLICK_KEYS.map((key) => {
          const isActive = active?.id === key.id;
          const dir = isActive ? active.dir : null;
          const isKanaKey = key.kind === "kana";
          const candidate = isKanaKey && dir ? kanaForKey(key, dir) : key.center;

          const legend = (direction: FlickDirection, value: string | undefined) => {
            if (!isKanaKey) return null;
            const selected = dir === direction;
            return (
              <span
                aria-hidden
                className={`pointer-events-none flex h-[11px] items-center justify-center font-jp text-[10px] font-bold leading-none transition-all duration-100 sm:text-[11px] ${
                  value
                    ? selected
                      ? "scale-125 font-black text-flame"
                      : isActive
                        ? "text-ink/25"
                        : "text-ink/50"
                    : "opacity-0"
                }`}
              >
                {value ?? "あ"}
              </span>
            );
          };

          return (
            <button
              key={key.id}
              type="button"
              disabled={disabled}
              aria-label={describeKey(key)}
              data-flick-key={key.id}
              onPointerDown={(event) => onPointerDown(event, key)}
              onPointerMove={(event) => onPointerMove(event, key)}
              onPointerUp={(event) => finishPointer(event, key, false)}
              onPointerCancel={(event) => finishPointer(event, key, true)}
              onKeyDown={(event) => onKeyDown(event, key)}
              onClick={(event) => {
                // Pointer presses are committed on pointerup; a click with
                // detail === 0 is keyboard activation (Enter / Space).
                if (disabled || event.detail !== 0) return;
                commit(key, "tap");
              }}
              className={`flick-key group relative flex touch-none select-none items-center justify-center overflow-hidden rounded-[18px] border-2 bg-cream transition-[transform,background-color,border-color,box-shadow] duration-100 disabled:opacity-50 sm:rounded-[20px] ${keyHeight} ${
                isActive
                  ? "-translate-y-[2px] scale-[0.985] border-flame bg-gold/40 shadow-[0_1px_0_0_#17203a]"
                  : "border-ink shadow-[0_4px_0_0_#17203a] hover:-translate-y-[1px] hover:bg-[#fffdf6] active:translate-y-[3px] active:shadow-[0_1px_0_0_#17203a]"
              } ${isKanaKey ? "" : "bg-paper-deep/70"}`}
            >
              {isKanaKey ? (
                <span aria-hidden className="pointer-events-none flex h-full w-full flex-col items-center justify-between px-[5px] py-[4px]">
                  {legend("up", key.up)}
                  <span className="flex w-full flex-1 items-center justify-between gap-0.5">
                    <span
                      aria-hidden
                      className={`flex w-[15px] shrink-0 justify-start font-jp text-[10px] font-bold leading-none transition-all duration-100 sm:text-[11px] ${
                        key.left
                          ? dir === "left"
                            ? "scale-125 font-black text-flame"
                            : isActive
                              ? "text-ink/25"
                              : "text-ink/50"
                          : "opacity-0"
                      }`}
                    >
                      {key.left ?? "あ"}
                    </span>
                    <span
                      className={`min-w-0 font-jp font-black leading-none transition-[transform,color] duration-100 ${centerSize} ${
                        isActive ? "scale-110 text-flame" : "text-ink"
                      }`}
                    >
                      {candidate}
                    </span>
                    <span
                      aria-hidden
                      className={`flex w-[15px] shrink-0 justify-end font-jp text-[10px] font-bold leading-none transition-all duration-100 sm:text-[11px] ${
                        key.right
                          ? dir === "right"
                            ? "scale-125 font-black text-flame"
                            : isActive
                              ? "text-ink/25"
                              : "text-ink/50"
                          : "opacity-0"
                      }`}
                    >
                      {key.right ?? "あ"}
                    </span>
                  </span>
                  {legend("down", key.down)}
                </span>
              ) : (
                <span
                  aria-hidden
                  className={`pointer-events-none relative z-10 flex flex-col items-center justify-center font-jp font-black leading-none transition-transform duration-100 ${
                    isActive ? "scale-110 text-flame" : "text-ink"
                  }`}
                >
                  <span className="text-[1.42rem] leading-none sm:text-[1.6rem]">{candidate}</span>
                  <span className="mt-1.5 font-sans text-[8px] font-extrabold uppercase tracking-[0.14em] text-ink/45">
                    {key.kind === "small" ? "small" : "dakuten"}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        {(
          [
            { id: "space", label: "space", kana: "空白", icon: null },
            { id: "backspace", label: "delete", kana: "もどる", icon: <Delete className="size-4" aria-hidden /> },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            data-flick-key={item.id}
            aria-label={item.id === "space" ? "Space" : "Delete last kana"}
            onPointerDown={(event) => {
              if (disabled) return;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onClick={(event) => {
              if (disabled || event.detail !== 0) return;
              onKey(item.id === "space" ? { type: "space" } : { type: "backspace" });
            }}
            onPointerUp={(event) => {
              if (disabled) return;
              onKey(item.id === "space" ? { type: "space" } : { type: "backspace" });
              try {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
              } catch {
                // ignore
              }
            }}
            className="flex h-10 touch-none items-center justify-center gap-2 rounded-xl border-2 border-ink/20 bg-paper-deep/60 font-display text-xs font-bold text-ink/70 transition active:translate-y-[2px] active:bg-paper-deep disabled:opacity-50"
          >
            {item.icon}
            <span className="font-jp text-sm font-bold text-ink">{item.kana}</span>
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
