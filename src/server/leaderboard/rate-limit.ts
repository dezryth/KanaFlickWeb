/**
 * Small in-memory sliding-window limiter used as a best-effort first line of
 * defence per client IP. Durable per-player limits are enforced in the
 * database by the service; this catches cookie-churning clients cheaply.
 */
export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly now: () => number;
  private readonly maxKeys: number;

  constructor(options: { limit: number; windowMs: number; now?: () => number; maxKeys?: number }) {
    this.limit = Math.max(1, Math.floor(options.limit));
    this.windowMs = options.windowMs;
    this.now = options.now ?? (() => Date.now());
    this.maxKeys = options.maxKeys ?? 10_000;
  }

  /** Returns true and records a hit when the key is under its limit. */
  allow(key: string): boolean {
    const current = this.now();
    const cutoff = current - this.windowMs;
    let entries = this.hits.get(key);
    if (entries) {
      entries = entries.filter((timestamp) => timestamp > cutoff);
      this.hits.delete(key);
    } else {
      entries = [];
    }

    if (entries.length >= this.limit) {
      this.hits.set(key, entries);
      return false;
    }

    entries.push(current);
    this.hits.set(key, entries);
    this.evictIfNeeded(current);
    return true;
  }

  reset(): void {
    this.hits.clear();
  }

  private evictIfNeeded(current: number): void {
    if (this.hits.size <= this.maxKeys) return;
    const cutoff = current - this.windowMs;
    for (const [key, entries] of this.hits) {
      if (!entries.some((timestamp) => timestamp > cutoff)) this.hits.delete(key);
      if (this.hits.size <= this.maxKeys) return;
    }
    // Still full of active keys: drop oldest entry to bound memory.
    const oldest = this.hits.keys().next().value;
    if (oldest !== undefined) this.hits.delete(oldest);
  }
}
