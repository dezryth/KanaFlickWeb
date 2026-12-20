"use client";

import { useMemo } from "react";
import type { CSSProperties } from "react";

const KANA = ["あ", "い", "う", "え", "お", "か", "き", "く", "け", "こ", "さ", "ん", "ー", "光", "空", "夢"];
const COLORS = ["#BB402A", "#FFD28B", "#17203A", "#FFF9EE", "#3D6A4F", "#FFB84D"];

interface Piece {
  left: number;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  size: number;
  color: string;
  kana: string | null;
}

/**
 * A restrained burst of kana and paper confetti for the results screen.
 * Purely decorative, pointer-events-free, and disabled for reduced motion.
 */
export function KanaConfetti({ count = 34, seed = 1 }: { count?: number; seed?: number }) {
  const pieces = useMemo<Piece[]>(() => {
    const rand = (index: number, salt: number) => {
      const value = Math.sin((seed + 1) * 12.9898 + (index + 1) * 78.233 + salt * 37.719) * 43758.5453;
      return value - Math.floor(value);
    };
    return Array.from({ length: count }, (_, index) => ({
      left: rand(index, 1) * 100,
      delay: rand(index, 2) * 0.9,
      duration: 2.4 + rand(index, 3) * 1.8,
      drift: (rand(index, 4) - 0.5) * 220,
      spin: 360 + rand(index, 5) * 720 * (rand(index, 6) > 0.5 ? 1 : -1),
      size: 18 + rand(index, 7) * 16,
      color: COLORS[Math.floor(rand(index, 8) * COLORS.length)],
      kana: index % 3 === 0 ? KANA[Math.floor(rand(index, 9) * KANA.length)] : null,
    }));
  }, [count, seed]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[65] overflow-hidden" aria-hidden>
      {pieces.map((piece, index) => {
        const style = {
          left: `${piece.left}%`,
          width: piece.kana ? "auto" : `${piece.size * 0.55}px`,
          height: piece.kana ? "auto" : `${piece.size * 0.8}px`,
          animationDelay: `${piece.delay}s`,
          animationDuration: `${piece.duration}s`,
          animationName: "confetti-fall",
          animationTimingFunction: "cubic-bezier(0.2, 0.55, 0.45, 1)",
          animationFillMode: "both",
          "--drift": `${piece.drift}px`,
          "--spin": `${piece.spin}deg`,
          color: piece.color,
          backgroundColor: piece.kana ? "transparent" : piece.color,
          borderRadius: piece.kana ? 0 : "3px",
          fontSize: piece.kana ? `${piece.size}px` : undefined,
        } as CSSProperties;
        return (
          <span key={index} className="absolute top-0 inline-block font-jp font-black leading-none" style={style}>
            {piece.kana}
          </span>
        );
      })}
    </div>
  );
}
