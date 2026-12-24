import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PLAYER_COOKIE_MAX_AGE_SECONDS,
  PLAYER_COOKIE_NAME,
} from "./config";
import {
  handleFinishSprint,
  handleGetLeaderboard,
  handleStartSprint,
  type LeaderboardHttpOptions,
} from "./http";
import { createLeaderboardService } from "./service";
import { createSqliteStore } from "./store";

const BASE_ORIGIN = "https://kanaflick.com";

async function setup(limits?: { startPerMinute?: number; ipStartsPerMinute?: number; ipFinishesPerMinute?: number }) {
  let now = Date.UTC(2026, 0, 1, 12, 0, 0);
  const store = await createSqliteStore(":memory:");
  const service = await createLeaderboardService({ store, now: () => now, limits });
  const options: LeaderboardHttpOptions = { getService: async () => service };
  return {
    service,
    options,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

function sameOriginHeaders(ip = "203.0.113.10"): Record<string, string> {
  return {
    host: "kanaflick.com",
    "user-agent": "Mozilla/5.0 (iPhone) Mobile",
    origin: BASE_ORIGIN,
    "content-type": "application/json",
    "x-forwarded-for": ip,
    "x-forwarded-proto": "https",
  };
}

function startRequest(name: unknown, options?: { cookie?: string; headers?: Record<string, string> }): Request {
  const headers: Record<string, string> = {
    ...sameOriginHeaders(),
    ...(options?.headers ?? {}),
  };
  if (options?.cookie) headers.cookie = options.cookie;
  return new Request(`${BASE_ORIGIN}/api/leaderboard/sprints`, {
    method: "POST",
    headers,
    body: JSON.stringify({ name, flickOnly: true }),
  });
}

function finishRequest(
  body: unknown,
  options?: { cookie?: string; headers?: Record<string, string>; rawBody?: string },
): Request {
  const headers: Record<string, string> = {
    ...sameOriginHeaders(),
    ...(options?.headers ?? {}),
  };
  if (options?.cookie) headers.cookie = options.cookie;
  return new Request(`${BASE_ORIGIN}/api/leaderboard/sprints/finish`, {
    method: "POST",
    headers,
    body: options?.rawBody ?? JSON.stringify(body),
  });
}

function cookieTokenFrom(response: Response): string {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) throw new Error("Missing Set-Cookie header");
  const match = setCookie.match(new RegExp(`${PLAYER_COOKIE_NAME}=([^;]+)`));
  if (!match) throw new Error(`Unexpected Set-Cookie: ${setCookie}`);
  return match[1];
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("leaderboard HTTP handlers", () => {
  it("runs the full start -> finish -> getLeaderboard flow with a secure persistent cookie", async () => {
    const { options, advance } = await setup();

    const empty = await handleGetLeaderboard(
      new Request(`${BASE_ORIGIN}/api/leaderboard`),
      options,
    );
    expect(empty.status).toBe(200);
    expect(empty.headers.get("cache-control")).toBe("no-store");
    expect(await empty.json()).toEqual({ entries: [] });

    const start = await handleStartSprint(startRequest("Yuki"), options);
    expect(start.status).toBe(201);
    expect(start.headers.get("cache-control")).toBe("no-store");
    const setCookie = start.headers.get("set-cookie");
    expect(setCookie).toContain(`${PLAYER_COOKIE_NAME}=`);
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain(`Max-Age=${PLAYER_COOKIE_MAX_AGE_SECONDS}`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    const cookieToken = cookieTokenFrom(start);
    expect(cookieToken).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const startBody = (await start.json()) as { token: string; expiresAt: number };
    expect(startBody.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(startBody.expiresAt).toBeGreaterThan(Date.UTC(2026, 0, 1, 12, 0, 0));

    // Starting again with the existing cookie keeps the same player: no new cookie.
    const restart = await handleStartSprint(
      startRequest("Yuki", { cookie: `${PLAYER_COOKIE_NAME}=${cookieToken}` }),
      options,
    );
    expect(restart.status).toBe(201);
    expect(restart.headers.get("set-cookie")).toBeNull();
    const restartBody = (await restart.json()) as { token: string };

    advance(35_000);
    const finish = await handleFinishSprint(
      finishRequest(
        { token: startBody.token, cpm: 120 },
        { cookie: `${PLAYER_COOKIE_NAME}=${cookieToken}` },
      ),
      options,
    );
    expect(finish.status).toBe(200);
    expect(await finish.json()).toMatchObject({ standings: { global: { rank: 1, cpm: 120 } } });

    const restartFinish = await handleFinishSprint(
      finishRequest(
        { token: restartBody.token, cpm: 100 },
        { cookie: `${PLAYER_COOKIE_NAME}=${cookieToken}` },
      ),
      options,
    );
    expect(restartFinish.status).toBe(200);

    const board = await handleGetLeaderboard(new Request(`${BASE_ORIGIN}/api/leaderboard?limit=10`), options);
    expect(board.status).toBe(200);
    const data = (await board.json()) as { entries: Array<{ name: string; cpm: number }> };
    expect(data.entries).toHaveLength(1);
    expect(data.entries[0].name).toMatch(/^Yuki #[A-HJ-NP-Z2-9]{4}$/);
    expect(data.entries[0].cpm).toBe(120);

    const limited = await handleGetLeaderboard(new Request(`${BASE_ORIGIN}/api/leaderboard?limit=1`), options);
    expect(limited.status).toBe(200);
    expect(((await limited.json()) as { entries: unknown[] }).entries).toHaveLength(1);
  }, 15_000);

  it("omits Secure only for development http requests while production keeps Secure", async () => {
    const { options } = await setup();
    const lanOrigin = "http://192.168.1.20:3000";
    const lanRequest = () =>
      new Request(`${lanOrigin}/api/leaderboard/sprints`, {
        method: "POST",
        headers: {
          host: "192.168.1.20:3000",
          "user-agent": "Mozilla/5.0 (Android) Mobile",
          origin: lanOrigin,
          "content-type": "application/json",
          "x-forwarded-for": "192.168.1.30",
          "x-forwarded-proto": "http",
        },
        body: JSON.stringify({ name: "LAN Tester", flickOnly: true }),
      });

    vi.stubEnv("NODE_ENV", "development");
    const devHttp = await handleStartSprint(lanRequest(), options);
    expect(devHttp.status).toBe(201);
    const devHttpCookie = devHttp.headers.get("set-cookie");
    expect(devHttpCookie).toContain(`${PLAYER_COOKIE_NAME}=`);
    expect(devHttpCookie).toContain("HttpOnly");
    expect(devHttpCookie).toContain("SameSite=Lax");
    expect(devHttpCookie).not.toContain("Secure");

    // Development over https still uses Secure.
    const devHttps = await handleStartSprint(startRequest("Secure Dev"), options);
    expect(devHttps.status).toBe(201);
    expect(devHttps.headers.get("set-cookie")).toContain("Secure");

    // Production always keeps Secure, even if a request arrives over http.
    vi.stubEnv("NODE_ENV", "production");
    const prodHttp = await handleStartSprint(lanRequest(), options);
    expect(prodHttp.status).toBe(201);
    const prodCookie = prodHttp.headers.get("set-cookie");
    expect(prodCookie).toContain(`${PLAYER_COOKIE_NAME}=`);
    expect(prodCookie).toContain("Secure");
  });

  it("rejects invalid GET limits", async () => {
    const { options } = await setup();
    for (const query of ["limit=0", "limit=101", "limit=abc", "limit=1.5"]) {
      const response = await handleGetLeaderboard(new Request(`${BASE_ORIGIN}/api/leaderboard?${query}`), options);
      expect(response.status).toBe(400);
      expect(((await response.json()) as { error: { code: string } }).error.code).toBe("invalid_request");
    }
  });

  it("blocks cross-origin, non-JSON and oversized requests", async () => {
    const { options } = await setup();

    const crossOrigin = await handleStartSprint(
      startRequest("Yuki", { headers: { origin: "https://evil.example" } }),
      options,
    );
    expect(crossOrigin.status).toBe(403);
    expect(((await crossOrigin.json()) as { error: { code: string } }).error.code).toBe("origin_not_allowed");

    const badContentType = await handleStartSprint(
      startRequest("Yuki", {
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          origin: BASE_ORIGIN,
        },
      }),
      options,
    );
    expect(badContentType.status).toBe(415);

    const badJson = await handleStartSprint(
      new Request(`${BASE_ORIGIN}/api/leaderboard/sprints`, {
        method: "POST",
        headers: sameOriginHeaders(),
        body: "{not json",
      }),
      options,
    );
    expect(badJson.status).toBe(400);

    const arrayBody = await handleStartSprint(
      new Request(`${BASE_ORIGIN}/api/leaderboard/sprints`, {
        method: "POST",
        headers: sameOriginHeaders(),
        body: JSON.stringify([{ name: "Yuki" }]),
      }),
      options,
    );
    expect(arrayBody.status).toBe(400);

    const tooLarge = await handleStartSprint(
      new Request(`${BASE_ORIGIN}/api/leaderboard/sprints`, {
        method: "POST",
        headers: sameOriginHeaders(),
        body: JSON.stringify({ name: "a".repeat(5_000) }),
      }),
      options,
    );
    expect(tooLarge.status).toBe(413);

    const oversized = await handleStartSprint(
      new Request(`${BASE_ORIGIN}/api/leaderboard/sprints`, {
        method: "POST",
        headers: { ...sameOriginHeaders(), "content-length": "5000" },
        body: JSON.stringify({ name: "Yuki" }),
      }),
      options,
    );
    expect(oversized.status).toBe(413);

    const nonStringName = await handleStartSprint(startRequest(123), options);
    expect(nonStringName.status).toBe(400);
    expect(((await nonStringName.json()) as { error: { code: string } }).error.code).toBe("invalid_name");
  });

  it("returns structured errors for invalid sessions, tokens and timing", async () => {
    const { options, advance } = await setup();

    const noCookieStart = await handleStartSprint(startRequest("Yuki"), options);
    const cookie = `${PLAYER_COOKIE_NAME}=${cookieTokenFrom(noCookieStart)}`;
    const startBody = (await noCookieStart.json()) as { token: string };

    const noCookieFinish = await handleFinishSprint(finishRequest({ token: startBody.token, cpm: 120 }), options);
    expect(noCookieFinish.status).toBe(401);
    expect(((await noCookieFinish.json()) as { error: { code: string } }).error.code).toBe("invalid_session");

    const badToken = await handleFinishSprint(
      finishRequest({ token: "not-a-token", cpm: 120 }, { cookie }),
      options,
    );
    expect(badToken.status).toBe(400);

    const badCpm = await handleFinishSprint(
      finishRequest({ token: startBody.token, cpm: "fast" }, { cookie }),
      options,
    );
    expect(badCpm.status).toBe(400);

    advance(1_000);
    const tooFast = await handleFinishSprint(
      finishRequest({ token: startBody.token, cpm: 500 }, { cookie }),
      options,
    );
    expect(tooFast.status).toBe(422);
    expect(((await tooFast.json()) as { error: { code: string } }).error.code).toBe("implausible_score");
  });

  it("maps rate limits to 429 with Retry-After", async () => {
    const { options } = await setup({ startPerMinute: 1 });
    const first = await handleStartSprint(startRequest("Yuki"), options);
    expect(first.status).toBe(201);
    const cookie = `${PLAYER_COOKIE_NAME}=${cookieTokenFrom(first)}`;
    const second = await handleStartSprint(startRequest("Yuki", { cookie }), options);
    expect(second.status).toBe(429);
    expect(second.headers.get("retry-after")).toBe("60");
    expect(((await second.json()) as { error: { code: string } }).error.code).toBe("rate_limited");
  });

  it("requires same-origin POSTs when an Origin header is present and accepts mobile requests without an Origin", async () => {
    const { options, advance } = await setup();
    const headers: Record<string, string> = {
      host: "kanaflick.com",
      "user-agent": "Mozilla/5.0 (iPhone) Mobile",
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.20",
    };
    const start = await handleStartSprint(
      new Request(`${BASE_ORIGIN}/api/leaderboard/sprints`, {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "CLI", flickOnly: true }),
      }),
      options,
    );
    expect(start.status).toBe(201);
    const cookie = `${PLAYER_COOKIE_NAME}=${cookieTokenFrom(start)}`;
    const token = ((await start.json()) as { token: string }).token;
    advance(35_000);
    const finish = await handleFinishSprint(
      new Request(`${BASE_ORIGIN}/api/leaderboard/sprints/finish`, {
        method: "POST",
        headers: { ...headers, cookie },
        body: JSON.stringify({ token, cpm: 120 }),
      }),
      options,
    );
    expect(finish.status).toBe(200);
  });
});

it("rejects desktop starts and finishes and requires a flick agreement", async () => {
  const { options } = await setup();
  const headers = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X)" };
  expect((await handleStartSprint(startRequest("Yuki", { headers }), options)).status).toBe(403);
  expect((await handleFinishSprint(finishRequest({}, { headers }), options)).status).toBe(403);
  const request = new Request(BASE_ORIGIN + "/api/leaderboard/sprints", {
    method: "POST", headers: sameOriginHeaders(), body: JSON.stringify({ name: "Yuki" }),
  });
  expect((await handleStartSprint(request, options)).status).toBe(403);
});
