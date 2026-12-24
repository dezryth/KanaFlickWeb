/**
 * Browser client for the KanaFlick global leaderboard.
 *
 * Public contract:
 *   startSprint(name)        -> POST {base}/sprints         -> run token
 *   finishSprint(token, cpm) -> POST {base}/sprints/finish  -> player standings
 *   getLeaderboard()         -> GET  {base}                 -> [{ name, cpm }]
 *
 * `base` defaults to the same-origin Next.js route `/api/leaderboard`. Every
 * request sends credentials so the server's persistent HttpOnly anonymous
 * cookie is attached; the cookie value itself is never readable by JS.
 */

export interface Standings {
  global: { rank: number; cpm: number };
  country?: { code: string; rank: number; cpm: number };
}

export interface LeaderboardRow {
  /** Display name with the player's unique tag, e.g. "Yuki #7K3Q". */
  name: string;
  cpm: number;
}

export interface LeaderboardClient {
  startSprint(name: string): Promise<string>;
  finishSprint(token: string, cpm: number, review?: boolean): Promise<Standings | undefined>;
  getLeaderboard(country?: string, regions?: (codes: string[], local?: string) => void): Promise<LeaderboardRow[]>;
}

export interface LeaderboardClientOptions {
  /** Base URL including the leaderboard prefix. Defaults to `/api/leaderboard`. */
  baseUrl?: string;
  /** Injectable fetch for tests. */
  fetchImpl?: typeof fetch;
}

const DEFAULT_BASE_URL = "/api/leaderboard";

async function failureMessage(response: Response): Promise<string> {
  let detail = "";
  try {
    const data = (await response.json()) as { error?: unknown };
    if (data && typeof data.error === "object" && data.error !== null) {
      const message = (data.error as { message?: unknown }).message;
      if (typeof message === "string") detail = message;
    } else if (data && typeof data.error === "string") {
      detail = data.error;
    }
  } catch {
    // Non-JSON error body; status is enough.
  }
  return `Leaderboard request failed (${response.status})${detail ? `: ${detail}` : ""}`;
}

export function createLeaderboardClient(options: LeaderboardClientOptions = {}): LeaderboardClient {
  const base = (options.baseUrl?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const fetchImpl: typeof fetch =
    options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));

  const postJson = (url: string, body: unknown) =>
    fetchImpl(url, {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });

  return {
    async startSprint(name: string): Promise<string> {
      const response = await postJson(`${base}/sprints`, { name, flickOnly: true });
      if (!response.ok) throw new Error(await failureMessage(response));
      const data = (await response.json()) as { token?: unknown };
      if (typeof data.token !== "string" || data.token.length === 0) {
        throw new Error("Leaderboard start response is missing token");
      }
      return data.token;
    },

    async finishSprint(token: string, cpm: number, review?: boolean): Promise<Standings | undefined> {
      const response = await postJson(`${base}/sprints/finish`, { token, cpm, review: review || undefined });
      if (!response.ok) throw new Error(await failureMessage(response));
      if (response.status !== 204) return (await response.json()).standings;
    },

    async getLeaderboard(country?: string, regions?: (codes: string[], local?: string) => void): Promise<LeaderboardRow[]> {
      const response = await fetchImpl(country ? `${base}?country=${encodeURIComponent(country)}` : base, {
        method: "GET",
        signal: AbortSignal.timeout(12000),
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(await failureMessage(response));
      const data = (await response.json()) as { entries?: unknown; countries?: string[]; local?: string };
      if (!data || !Array.isArray(data.entries)) {
        throw new Error("Leaderboard response is missing entries");
      }
      regions?.(data.countries ?? [], data.local);
      const rows: LeaderboardRow[] = [];
      for (const entry of data.entries) {
        if (!entry || typeof entry !== "object") continue;
        const row = entry as { name?: unknown; cpm?: unknown };
        if (typeof row.name !== "string") continue;
        if (typeof row.cpm !== "number" || !Number.isFinite(row.cpm)) continue;
        rows.push({ name: row.name, cpm: row.cpm });
      }
      return rows;
    },
  };
}

const defaultClient = createLeaderboardClient();

/** Starts a server-timed sprint for `name` and returns the single-use run token. */
export function startSprint(name: string): Promise<string> {
  return defaultClient.startSprint(name);
}

/** Submits the sprint result; the server validates timing and keeps only the best. */
export function finishSprint(token: string, cpm: number, review?: boolean): Promise<Standings | undefined> {
  return defaultClient.finishSprint(token, cpm, review);
}

/** Fetches the global top scores; every name includes its unique tag. */
export function getLeaderboard(...args: Parameters<LeaderboardClient["getLeaderboard"]>) {
  return defaultClient.getLeaderboard(...args);
}
