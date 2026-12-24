import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createLeaderboardClient,
  finishSprint as defaultFinishSprint,
  getLeaderboard as defaultGetLeaderboard,
  startSprint as defaultStartSprint,
} from "./leaderboard-client";
import {
  finishSprint as reexportedFinishSprint,
  getLeaderboard as reexportedGetLeaderboard,
  startSprint as reexportedStartSprint,
} from "./leaderboard";

interface RecordedCall {
  url: string;
  init?: RequestInit;
}

function fakeFetch(calls: RecordedCall[], handler: (call: RecordedCall) => Response | Promise<Response>): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = { url: String(input), init };
    calls.push(call);
    return handler(call);
  }) as typeof fetch;
}

describe("leaderboard client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts a sprint, finishes it, and reads tagged leaderboard rows", async () => {
    const calls: RecordedCall[] = [];
    const fetchImpl = fakeFetch(calls, ({ url, init }) => {
      if (url.endsWith("/sprints") && init?.method === "POST") {
        return Response.json({ token: "run-token-abc", expiresAt: 123 }, { status: 201 });
      }
      if (url.endsWith("/sprints/finish") && init?.method === "POST") {
        return new Response(null, { status: 204 });
      }
      if (init?.method === "GET") {
        return Response.json({
          entries: [
            { name: "Yuki #A2B3", cpm: 140 },
            { name: "Bad row", cpm: "fast" },
            { name: 42, cpm: 99 },
            { name: "Mina #C7D8", cpm: 125.5 },
          ],
        });
      }
      return new Response("not found", { status: 404 });
    });

    const client = createLeaderboardClient({ baseUrl: "https://api.example.com/lb/", fetchImpl });

    const token = await client.startSprint("Scott");
    expect(token).toBe("run-token-abc");
    expect(calls[0].url).toBe("https://api.example.com/lb/sprints");
    expect(calls[0].init).toMatchObject({
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name: "Scott", flickOnly: true }),
    });

    await expect(client.finishSprint("run-token-abc", 128.4)).resolves.toBeUndefined();
    expect(calls[1].url).toBe("https://api.example.com/lb/sprints/finish");
    expect(calls[1].init).toMatchObject({
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ token: "run-token-abc", cpm: 128.4 }),
    });

    const rows = await client.getLeaderboard();
    expect(rows).toEqual([
      { name: "Yuki #A2B3", cpm: 140 },
      { name: "Mina #C7D8", cpm: 125.5 },
    ]);
    expect(calls[2].url).toBe("https://api.example.com/lb");
    expect(calls[2].init).toMatchObject({
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
    });
  });

  it("surfaces server error messages and rejects malformed responses", async () => {
    const serverError = createLeaderboardClient({
      baseUrl: "/api/leaderboard",
      fetchImpl: fakeFetch([], () =>
        Response.json({ error: { code: "rate_limited", message: "Too many sprints" } }, { status: 429 }),
      ),
    });
    await expect(serverError.startSprint("Scott")).rejects.toThrow("(429): Too many sprints");
    await expect(serverError.finishSprint("token", 100)).rejects.toThrow("429");

    const missingToken = createLeaderboardClient({
      baseUrl: "/api/leaderboard",
      fetchImpl: fakeFetch([], () => Response.json({ nope: true }, { status: 201 })),
    });
    await expect(missingToken.startSprint("Scott")).rejects.toThrow("token");

    const malformedBoard = createLeaderboardClient({
      baseUrl: "/api/leaderboard",
      fetchImpl: fakeFetch([], () => Response.json({ scores: [] })),
    });
    await expect(malformedBoard.getLeaderboard()).rejects.toThrow("entries");

    const failingEmpty = createLeaderboardClient({
      baseUrl: "/api/leaderboard",
      fetchImpl: fakeFetch([], () => new Response("down", { status: 503 })),
    });
    await expect(failingEmpty.getLeaderboard()).rejects.toThrow("503");
  });

  it("exposes the default same-origin functions with the required contract", async () => {
    const calls: RecordedCall[] = [];
    vi.stubGlobal(
      "fetch",
      fakeFetch(calls, ({ url, init }) => {
        if (url === "/api/leaderboard/sprints") {
          return Response.json({ token: "default-run-token" }, { status: 201 });
        }
        if (url === "/api/leaderboard/sprints/finish") {
          return new Response(null, { status: 204 });
        }
        if (url === "/api/leaderboard" && init?.method === "GET") {
          return Response.json({ entries: [{ name: "Yuki #A2B3", cpm: 140 }] });
        }
        return new Response("not found", { status: 404 });
      }),
    );

    // Also verifies the re-exports consumed by the UI in src/lib/leaderboard.ts.
    await expect(defaultStartSprint("Yuki")).resolves.toBe("default-run-token");
    await expect(defaultFinishSprint("default-run-token", 140)).resolves.toBeUndefined();
    await expect(defaultGetLeaderboard()).resolves.toEqual([{ name: "Yuki #A2B3", cpm: 140 }]);
    await expect(reexportedStartSprint("Yuki")).resolves.toBe("default-run-token");
    await expect(reexportedFinishSprint("default-run-token", 140)).resolves.toBeUndefined();
    await expect(reexportedGetLeaderboard()).resolves.toEqual([{ name: "Yuki #A2B3", cpm: 140 }]);

    expect(calls.every((call) => call.init?.credentials === "include")).toBe(true);
  });
});
