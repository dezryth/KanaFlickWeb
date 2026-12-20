import { describe, expect, it } from "vitest";
import {
  createLocalProvider,
  createRemoteProvider,
  resolveLeaderboardProvider,
  type LeaderboardEntry,
} from "./leaderboard";

describe("leaderboard providers", () => {
  const records = [
    { cpm: 132.5, date: "2026-12-20T00:00:00.000Z" },
    { cpm: 110, date: "2026-12-19T00:00:00.000Z" },
  ];

  it("serves the local top three with generated grades", async () => {
    const provider = createLocalProvider({ getRecords: () => records, getNickname: () => "Scott" });
    expect(provider.kind).toBe("local");
    const entries = await provider.fetchTop(3);
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({ name: "Scott", cpm: 132.5, grade: "S", isYou: true });
    expect(entries[1]).toMatchObject({ name: "Scott", cpm: 110, grade: "A" });
    await expect(provider.submit({ name: "Scott", cpm: 120, grade: "A+", date: "2026-12-20" })).resolves.toBeUndefined();
  });

  it("uses the local provider when no remote URL is configured", () => {
    const provider = resolveLeaderboardProvider({ getRecords: () => records }, "  ");
    expect(provider.kind).toBe("local");
  });

  it("switches to the remote provider when a URL is configured", () => {
    const provider = resolveLeaderboardProvider({ getRecords: () => records }, "https://api.example.com/");
    expect(provider.kind).toBe("remote");
    expect(provider.label).toBe("Global board");
  });

  it("speaks the documented HTTP contract for the remote provider", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const entries: LeaderboardEntry[] = [
      { id: "1", name: "Yuki", cpm: 140, grade: "S", date: "2026-12-20" },
      { id: "2", name: "Bad row", cpm: Number.NaN, grade: "F", date: "2026-12-20" },
    ];
    const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      if (init?.method === "POST") return new Response(null, { status: 204 });
      return new Response(JSON.stringify({ entries }), { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;

    const provider = createRemoteProvider("https://api.example.com/", fakeFetch);
    const top = await provider.fetchTop(25);
    expect(calls[0]).toEqual({
      url: "https://api.example.com/scores?limit=25",
      init: { headers: { Accept: "application/json" } },
    });
    expect(top).toHaveLength(1);
    expect(top[0].name).toBe("Yuki");

    await provider.submit({ name: "Scott", cpm: 128.4, grade: "A+", date: "2026-12-20T00:00:00.000Z" });
    expect(calls[1].url).toBe("https://api.example.com/scores");
    expect(calls[1].init?.method).toBe("POST");
    expect(JSON.parse(String(calls[1].init?.body))).toMatchObject({ name: "Scott", cpm: 128.4 });
  });

  it("throws on failed or malformed remote responses", async () => {
    const failing = (async () => new Response("nope", { status: 503 })) as unknown as typeof fetch;
    await expect(createRemoteProvider("https://api.example.com", failing).fetchTop()).rejects.toThrow("503");

    const malformed = (async () => new Response(JSON.stringify({ scores: [] }), { status: 200 })) as unknown as typeof fetch;
    await expect(createRemoteProvider("https://api.example.com", malformed).fetchTop()).rejects.toThrow("entries");
  });
});
