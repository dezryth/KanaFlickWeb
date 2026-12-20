/**
 * Tiny Web Audio synth for game feedback — no audio files to download.
 * Sounds are deliberately soft: a woodblock tick, a chime for each word, and
 * a short fanfare shaped by the rank you earned.
 */

interface Tone {
  freq: number;
  to?: number;
  duration: number;
  delay?: number;
  type?: OscillatorType;
  gain?: number;
}

export class SoundPlayer {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /** Must be called from a user gesture at least once to unlock audio on mobile. */
  unlock(): void {
    if (typeof window === "undefined") return;
    const Ctor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      if (!this.ctx) this.ctx = new Ctor();
      if (this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      // Audio is a nice-to-have; never let it break a run.
    }
  }

  private play(tones: Tone[]): void {
    if (!this.enabled) return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      const base = ctx.currentTime + 0.01;
      for (const tone of tones) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = base + (tone.delay ?? 0);
        const end = start + tone.duration;
        osc.type = tone.type ?? "sine";
        osc.frequency.setValueAtTime(tone.freq, start);
        if (tone.to) osc.frequency.exponentialRampToValueAtTime(tone.to, end);
        const peak = tone.gain ?? 0.04;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(end + 0.03);
      }
    } catch {
      // Ignore audio errors (autoplay policies, closed contexts, etc.).
    }
  }

  /** Soft wooden tick for each flick-pad key. */
  key(): void {
    this.play([
      { freq: 560, to: 360, duration: 0.055, gain: 0.028, type: "sine" },
      { freq: 1250, to: 900, duration: 0.02, gain: 0.008, type: "triangle" },
    ]);
  }

  /** Slightly lower tick for Backspace. */
  erase(): void {
    this.play([{ freq: 300, to: 190, duration: 0.06, gain: 0.024, type: "sine" }]);
  }

  /** Bright two-step chime when a word lands. */
  word(): void {
    this.play([
      { freq: 784, duration: 0.16, gain: 0.032, delay: 0, type: "sine" },
      { freq: 1046.5, duration: 0.22, gain: 0.036, delay: 0.065, type: "sine" },
      { freq: 1568, duration: 0.18, gain: 0.012, delay: 0.065, type: "triangle" },
    ]);
  }

  /** End-of-run fanfare; higher grades get a longer ladder. */
  finish(grade: string): void {
    const high = grade === "S" || grade === "A+" || grade === "A";
    const notes = high ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 493.88, 587.33, 783.99];
    this.play(
      notes.map((freq, index) => ({
        freq,
        duration: index === notes.length - 1 ? 0.5 : 0.2,
        gain: index === notes.length - 1 ? 0.045 : 0.034,
        delay: index * 0.085,
        type: index === notes.length - 1 ? "triangle" : "sine",
      })),
    );
  }

  /** Gentle falling motif for practice warm-ups or unranked finishes. */
  softFinish(): void {
    this.play([
      { freq: 587.33, duration: 0.2, gain: 0.032, type: "sine" },
      { freq: 493.88, duration: 0.22, gain: 0.03, delay: 0.1, type: "sine" },
      { freq: 392, duration: 0.34, gain: 0.03, delay: 0.2, type: "sine" },
    ]);
  }
}

/** Safe vibration helper (Android / supported browsers only). */
export function haptic(pattern: number | number[]): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration.
  }
}
