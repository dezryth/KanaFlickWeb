import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { formatCpm } from "./ranks";
import { cardRankLine, type SharePayload } from "./share";

/**
 * Dynamic Open Graph images. The heavy visual backdrop is a pre-rendered PNG
 * (public/og/background.png); Satori paints the crisp text, panels and badges
 * on top using the small font subsets in public/fonts/og.
 */

interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 500 | 700 | 800;
  style: "normal" | "italic";
}

const OG_DIR = path.join(process.cwd(), "public", "fonts", "og");

async function readFont(file: string, name: string, weight: OgFont["weight"], style: OgFont["style"]): Promise<OgFont> {
  const buffer = await readFile(path.join(OG_DIR, file));
  const data = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  return { name, data, weight, style };
}

let fontsPromise: Promise<OgFont[]> | null = null;

function loadOgFonts(): Promise<OgFont[]> {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      readFont("bricolage-800.ttf", "Bricolage", 800, "normal"),
      readFont("bricolage-500.ttf", "Bricolage", 700, "normal"),
      readFont("bricolage-500.ttf", "Bricolage", 500, "normal"),
      readFont("instrument-serif-italic.ttf", "Instrument", 400, "italic"),
      readFont("instrument-serif-regular.ttf", "Instrument", 400, "normal"),
      readFont("zen-maru-bold.ttf", "ZenMaru", 700, "normal"),
    ]);
  }
  return fontsPromise;
}

let backgroundPromise: Promise<string> | null = null;

function loadBackground(): Promise<string> {
  if (!backgroundPromise) {
    backgroundPromise = readFile(path.join(process.cwd(), "public", "og", "background.png")).then(
      (buffer) => `data:image/png;base64,${buffer.toString("base64")}`,
    );
  }
  return backgroundPromise;
}

const INK = "#17203A";
const CREAM = "#FFF9EE";
const FLAME = "#BB402A";
const GOLD = "#FFD28B";
const PAPER = "#F8F1E5";

function Background({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={1200} height={630} style={{ position: "absolute", inset: 0, width: 1200, height: 630 }} />;
}

function BrandMark({ size = 58 }: { size?: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: FLAME,
        border: `2px solid ${INK}`,
        color: CREAM,
        fontFamily: "ZenMaru",
        fontSize: size * 0.58,
        lineHeight: 1,
        position: "relative",
      }}
    >
      あ
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: size * 0.12,
          top: size * 0.11,
          width: size * 0.19,
          height: size * 0.19,
          borderRadius: 999,
          background: GOLD,
        }}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        minWidth: 132,
        padding: "14px 18px",
        borderRadius: 20,
        border: "1.5px solid rgba(23,32,58,0.14)",
        background: "rgba(248,241,229,0.82)",
      }}
    >
      <div style={{ display: "flex", fontSize: 15, fontWeight: 700, letterSpacing: 2.4, color: "rgba(23,32,58,0.52)" }}>{label}</div>
      <div style={{ display: "flex", marginTop: 4, fontFamily: "Bricolage", fontWeight: 800, fontSize: 38, lineHeight: 1, letterSpacing: -1.2, color: INK }}>
        {value}
      </div>
    </div>
  );
}

function RankPanel({ grade, label = "GRADE" }: { grade: string; label?: string }) {
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        left: 782,
        top: 46,
        width: 370,
        height: 538,
        borderRadius: 38,
        background: INK,
        border: `2px solid ${INK}`,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: -74,
          top: -96,
          width: 230,
          height: 230,
          borderRadius: 999,
          background: GOLD,
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: 22,
          top: 22,
          width: 118,
          height: 118,
          borderRadius: 999,
          border: "2px solid rgba(23,32,58,0.14)",
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 26,
          bottom: 22,
          fontFamily: "ZenMaru",
          fontSize: 24,
          letterSpacing: 10,
          color: "rgba(255,249,238,0.2)",
        }}
      >
        あいうえお
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 700, fontSize: 19, letterSpacing: 9, color: GOLD, marginLeft: 9 }}>{label}</div>
        <div
          style={{
            display: "flex",
            marginTop: 14,
            fontFamily: "Bricolage",
            fontWeight: 800,
            fontSize: grade.length > 1 ? 190 : 220,
            lineHeight: 0.84,
            letterSpacing: -10,
            color: GOLD,
            textShadow: "9px 9px 0 #bb402a",
          }}
        >
          {grade}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 42,
            padding: "9px 20px",
            borderRadius: 999,
            border: "1.5px solid rgba(255,249,238,0.22)",
            color: "rgba(255,249,238,0.82)",
            fontFamily: "ZenMaru",
            fontSize: 20,
            letterSpacing: 1,
          }}
        >
          かなフリック
        </div>
      </div>
    </div>
  );
}

export async function renderHomeOg(): Promise<ImageResponse> {
  const [fonts, background] = await Promise.all([loadOgFonts(), loadBackground()]);

  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: 1200, height: 630, background: PAPER }}>
        <Background src={background} />

        <div style={{ display: "flex", position: "absolute", left: 64, top: 50, width: 690, height: 530, flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <BrandMark size={58} />
            <div style={{ display: "flex", marginLeft: 16, fontFamily: "Bricolage", fontWeight: 800, fontSize: 36, letterSpacing: -1.6, color: INK }}>KanaFlick</div>
            <div style={{ display: "flex", marginLeft: 18, fontFamily: "ZenMaru", fontSize: 18, color: "rgba(23,32,58,0.55)" }}>かなフリック</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 800, fontSize: 106, lineHeight: 0.92, letterSpacing: -5, color: INK }}>Flick kana.</div>
            <div style={{ display: "flex", alignItems: "baseline", fontFamily: "Bricolage", fontWeight: 800, fontSize: 106, lineHeight: 0.98, letterSpacing: -5, color: INK }}>
              Chase the&nbsp;
              <span style={{ fontFamily: "Instrument", fontStyle: "italic", fontWeight: 400, fontSize: 122, letterSpacing: -2, color: FLAME }}>sun.</span>
            </div>
            <div style={{ display: "flex", marginTop: 22, fontFamily: "Bricolage", fontWeight: 500, fontSize: 26, lineHeight: 1.35, color: "rgba(23,32,58,0.72)", maxWidth: 640 }}>
              The 10-key kana typing game for Japanese learners. Race 60 kana for free and share your rank.
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", padding: "17px 28px", borderRadius: 999, background: FLAME, border: `2px solid ${INK}`, boxShadow: `5px 5px 0 0 ${INK}`, color: CREAM, fontFamily: "Bricolage", fontWeight: 800, fontSize: 25 }}>
              Start your free sprint&nbsp;&nbsp;→
            </div>
            <div style={{ display: "flex", marginLeft: 26, fontFamily: "Bricolage", fontWeight: 700, fontSize: 21, color: "rgba(23,32,58,0.62)" }}>kanaflick.com</div>
          </div>
        </div>

        {/* Right feature panel */}
        <div style={{ display: "flex", position: "absolute", left: 782, top: 46, width: 370, height: 538, borderRadius: 38, background: INK, border: `2px solid ${INK}`, overflow: "hidden", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "34px 0 30px 0" }}>
          <div style={{ display: "flex", position: "absolute", right: -74, top: -96, width: 230, height: 230, borderRadius: 999, background: GOLD }} />
          <div style={{ display: "flex", position: "absolute", right: 16, top: 10, width: 104, height: 104, borderRadius: 999, border: "2px solid rgba(23,32,58,0.14)" }} />
          <div style={{ display: "flex", alignSelf: "flex-start", marginLeft: 30, padding: "9px 17px", borderRadius: 999, border: "1.5px solid rgba(255,210,139,0.45)", background: INK, color: GOLD, fontFamily: "Bricolage", fontWeight: 700, fontSize: 16, letterSpacing: 2.6 }}>
            10-KEY KANA
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 24 }}>
            <div style={{ display: "flex", fontFamily: "ZenMaru", fontSize: 210, lineHeight: 0.86, color: GOLD, textShadow: "9px 9px 0 #bb402a" }}>あ</div>
            <div style={{ display: "flex", marginTop: 26, fontFamily: "Bricolage", fontWeight: 800, fontSize: 34, lineHeight: 1.05, letterSpacing: -1.2, color: CREAM, textAlign: "center" }}>
              60 kana. One run.
            </div>
            <div style={{ display: "flex", marginTop: 8, fontFamily: "Bricolage", fontWeight: 500, fontSize: 22, color: "rgba(255,249,238,0.65)" }}>S rank starts at 130 CPM</div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {["8,337 words", "10 ranks", "Free"].map((item) => (
              <div key={item} style={{ display: "flex", padding: "8px 15px", borderRadius: 999, background: "rgba(255,249,238,0.09)", border: "1px solid rgba(255,249,238,0.14)", color: "rgba(255,249,238,0.82)", fontFamily: "Bricolage", fontWeight: 700, fontSize: 17 }}>
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
}

export interface ResultOgInput {
  ranks?: SharePayload["ranks"];
  date?: string;
  name: string;
  cpm: number;
  seconds: number;
  kana: number;
  words: number;
  grade: string;
  /** Share code for the challenge link printed on the card. */
  shareCode?: string;
}

export async function renderResultOg(input: ResultOgInput): Promise<ImageResponse> {
  const [fonts, background] = await Promise.all([loadOgFonts(), loadBackground()]);
  const grade = input.grade;
  const name = input.name || "Kana Flicker";

  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: 1200, height: 630, background: PAPER }}>
        <Background src={background} />

        <div style={{ display: "flex", position: "absolute", left: 64, top: 50, width: 690, height: 530, flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: 690 }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <BrandMark size={54} />
              <div style={{ display: "flex", marginLeft: 14, fontFamily: "Bricolage", fontWeight: 800, fontSize: 33, letterSpacing: -1.5, color: INK }}>KanaFlick</div>
            </div>
            <div style={{ display: "flex", padding: "9px 18px", borderRadius: 999, border: "1.5px solid rgba(23,32,58,0.18)", background: "rgba(255,249,238,0.72)", fontFamily: "Bricolage", fontWeight: 700, fontSize: 15, letterSpacing: 2.4, color: "rgba(23,32,58,0.68)" }}>
              FREE TO PLAY · 60 KANA
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "baseline", fontFamily: "Bricolage", fontWeight: 700, fontSize: 27, letterSpacing: 2.6, color: FLAME, textTransform: "uppercase" }}>
              {name}&nbsp;
              <span style={{ color: "rgba(23,32,58,0.52)" }}>hit</span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", marginTop: 6 }}>
              <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 800, fontSize: 154, lineHeight: 0.82, letterSpacing: -8.5, color: INK }}>{formatCpm(input.cpm)}</div>
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 22, paddingBottom: 12 }}>
                <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 800, fontSize: 35, lineHeight: 1, letterSpacing: 2, color: INK }}>CPM</div>
                <div style={{ display: "flex", marginTop: 8, fontFamily: "Bricolage", fontWeight: 500, fontSize: 20, color: "rgba(23,32,58,0.6)" }}>kana per minute</div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", gap: 14 }}>
              <Stat label="TIME" value={`${input.seconds.toFixed(1)}s`} />
              <Stat label="KANA" value={String(input.kana)} />
              <Stat label="WORDS" value={String(input.words)} />
            </div>
            {input.ranks && input.date ? (
              <div style={{ display: "flex", flexDirection: "column", marginTop: 14, fontFamily: "Bricolage" }}>
                <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: FLAME }}>{cardRankLine(input.ranks)}</div>
                <div style={{ display: "flex", fontSize: 20, fontWeight: 500, color: INK }}>As of {input.date} UTC · {input.shareCode?.startsWith("g-") ? `kanaflick.com/r/${input.shareCode}` : "kanaflick.com"}</div>
              </div>
            ) : <div style={{ display: "flex", flexDirection: "column", marginTop: 18 }}>
              <div style={{ display: "flex", alignItems: "center", fontFamily: "Bricolage", fontWeight: 500, fontSize: 22, color: "rgba(23,32,58,0.66)" }}>
                <span style={{ fontWeight: 800, color: FLAME }}>{input.shareCode?.startsWith("g-") ? "Race my ghost!" : "Think you can flick faster?"}</span>
                <span style={{ marginLeft: 10 }}>→ kanaflick.com</span>
              </div>
              {input.shareCode ? (
                <div style={{ display: "flex", marginTop: 6, fontFamily: "Bricolage", fontWeight: 500, fontSize: 15, letterSpacing: 0.2, color: "rgba(23,32,58,0.46)" }}>
                  kanaflick.com/r/{input.shareCode}
                </div>
              ) : null}
            </div>}
          </div>
        </div>

        <RankPanel grade={grade} />
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
}

export function resultOgFromPayload(payload: SharePayload | null, shareCode?: string): ResultOgInput {
  if (!payload) return { name: "Kana Flicker", cpm: 128.4, seconds: 28, kana: 62, words: 16, grade: "A+" };
  return {
    name: payload.name,
    ranks: payload.ranks,
    date: payload.date,
    cpm: payload.cpm,
    seconds: payload.seconds,
    kana: payload.kana,
    words: payload.words,
    grade: payload.grade,
    shareCode: shareCode && /^[A-Za-z0-9_-]+$/.test(shareCode) ? shareCode : undefined,
  };
}
