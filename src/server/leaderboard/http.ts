import { mobileBrowser } from "@/lib/fair-play";
import {
  DEFAULT_LEADERBOARD_LIMIT,
  LeaderboardConfigError,
  MAX_LEADERBOARD_LIMIT,
  PLAYER_COOKIE_MAX_AGE_SECONDS,
  PLAYER_COOKIE_NAME,
} from "./config";
import {
  createLeaderboardService,
  LeaderboardError,
  LeaderboardService,
} from "./service";
import { createStoreFromEnv } from "./store";

export interface LeaderboardHttpOptions {
  /** Injectable service factory for tests; defaults to the env-backed singleton. */
  getService?: () => Promise<LeaderboardService>;
}

let defaultServicePromise: Promise<LeaderboardService> | null = null;

export function getDefaultLeaderboardService(): Promise<LeaderboardService> {
  if (!defaultServicePromise) {
    defaultServicePromise = (async () => {
      const store = await createStoreFromEnv();
      return createLeaderboardService({ store });
    })().catch((error) => {
      defaultServicePromise = null;
      throw error;
    });
  }
  return defaultServicePromise;
}

function resolveService(options?: LeaderboardHttpOptions): Promise<LeaderboardService> {
  return (options?.getService ?? getDefaultLeaderboardService)();
}

function jsonError(status: number, code: string, message: string, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return Response.json({ error: { code, message } }, { status, headers });
}

export function handleError(error: unknown): Response {
  if (error instanceof LeaderboardError) {
    const headers: Record<string, string> = {};
    if (error.status === 429) headers["Retry-After"] = "60";
    return jsonError(error.status, error.code, error.message, headers);
  }
  if (error instanceof LeaderboardConfigError) {
    return jsonError(503, "unavailable", "The global leaderboard is not configured.");
  }
  console.error("[leaderboard] request failed", error);
  return jsonError(500, "internal_error", "Internal server error");
}

function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    const raw = part.slice(separator + 1).trim();
    if (!raw) return null;
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

function requestProtocol(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (forwarded) return forwarded;
  try {
    return new URL(request.url).protocol.replace(/:$/, "").toLowerCase();
  } catch {
    return "http";
  }
}

function requestHost(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.toLowerCase();
  const host = request.headers.get("host")?.trim();
  if (host) return host.toLowerCase();
  try {
    return new URL(request.url).host.toLowerCase();
  } catch {
    return "";
  }
}

export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  const host = requestHost(request);
  return Boolean(host) && parsed.host.toLowerCase() === host && parsed.protocol === `${requestProtocol(request)}:`;
}

function buildPlayerCookie(token: string, request: Request): string {
  // Persistent, HttpOnly, SameSite=Lax; token is 256 bits of entropy.
  // Production (and every non-development environment) always gets Secure.
  // During `next dev`, iPhone/LAN testing over plain http needs a non-Secure
  // cookie or browsers silently drop it; development https still keeps Secure.
  const isDevHttp = process.env.NODE_ENV === "development" && requestProtocol(request) === "http";
  const parts = [
    `${PLAYER_COOKIE_NAME}=${token}`,
    "Path=/",
    `Max-Age=${PLAYER_COOKIE_MAX_AGE_SECONDS}`,
    "HttpOnly",
  ];
  if (!isDevHttp) parts.push("Secure");
  parts.push("SameSite=Lax");
  return parts.join("; ");
}

export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  const contentType = request.headers.get("content-type");
  if (!contentType || !contentType.toLowerCase().includes("application/json")) {
    throw new LeaderboardError(415, "unsupported_media_type", "Content-Type must be application/json");
  }
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const length = Number(contentLength);
    if (!Number.isFinite(length) || length > maxBytes) {
      throw new LeaderboardError(413, "payload_too_large", "Request body is too large");
    }
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    throw new LeaderboardError(413, "payload_too_large", "Request body is too large");
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new LeaderboardError(400, "invalid_request", "Request body must be valid JSON");
  }
}

function assertJsonObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new LeaderboardError(400, "invalid_request", "Request body must be a JSON object");
  }
  return value as Record<string, unknown>;
}

// Only trust the hosting platform for score attribution. Never accept a
// country from the score payload or persist an IP in leaderboard tables.
function requestCountry(request: Request) {
  if (process.env.VERCEL !== "1") return undefined;
  const code = request.headers.get("x-vercel-ip-country");
  return code && /^[A-Z]{2}$/.test(code) && code !== "XX" && code !== "ZZ" ? code : undefined;
}

export async function handleGetLeaderboard(
  request: Request,
  options?: LeaderboardHttpOptions,
): Promise<Response> {
  try {
    const url = new URL(request.url);
    const rawLimit = url.searchParams.get("limit");
    let limit = DEFAULT_LEADERBOARD_LIMIT;
    if (rawLimit !== null) {
      if (!/^\d+$/.test(rawLimit)) {
        throw new LeaderboardError(
          400,
          "invalid_request",
          `limit must be an integer between 1 and ${MAX_LEADERBOARD_LIMIT}`,
        );
      }
      limit = Number(rawLimit);
    }
    const service = await resolveService(options);
    const country = url.searchParams.get("country") ?? undefined;
    if (country !== undefined && !/^[A-Z]{2}$/.test(country)) {
      throw new LeaderboardError(400, "invalid_request", "Expected a two-letter country code");
    }
    const [entries, countries] = await Promise.all([service.getLeaderboard(limit, country), service.countries()]);
    const local = requestCountry(request);
    return Response.json(
      { entries, ...(countries.length ? { countries } : {}), local },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  } catch (error) {
    return handleError(error);
  }
}

function requireMobile(request: Request) {
  if (!mobileBrowser(request.headers.get("user-agent") ?? "")) {
    throw new LeaderboardError(403, "mobile_required", "Ranked sprints require a mobile flick keyboard.");
  }
}

export async function handleStartSprint(
  request: Request,
  options?: LeaderboardHttpOptions,
): Promise<Response> {
  try {
    if (!isAllowedOrigin(request)) {
      throw new LeaderboardError(403, "origin_not_allowed", "Cross-origin requests are not allowed");
    }
    const body = assertJsonObject(await readJsonBody(request, 2_048));
    requireMobile(request);
    if (body.flickOnly !== true) throw new LeaderboardError(403, "confirmation_required", "Confirm the flick-only rules first.");
    const service = await resolveService(options);
    const result = await service.startSprint({
      cookieToken: getCookie(request, PLAYER_COOKIE_NAME),
      name: body.name,
      ip: getClientIp(request),
    });

    const headers = new Headers({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    if (result.cookieToken) {
      headers.set("Set-Cookie", buildPlayerCookie(result.cookieToken, request));
    }
    return Response.json(
      { token: result.token, expiresAt: result.expiresAt },
      { status: 201, headers },
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function handleFinishSprint(
  request: Request,
  options?: LeaderboardHttpOptions,
): Promise<Response> {
  try {
    if (!isAllowedOrigin(request)) {
      throw new LeaderboardError(403, "origin_not_allowed", "Cross-origin requests are not allowed");
    }
    const body = assertJsonObject(await readJsonBody(request, 1_024));
    const service = await resolveService(options);
    requireMobile(request);
    const standings = await service.finishSprint({
      review: body.review === true,
      cookieToken: getCookie(request, PLAYER_COOKIE_NAME),
      token: body.token,
      cpm: body.cpm,
      country: requestCountry(request),
      ip: getClientIp(request),
    });
    return Response.json({ standings }, {
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
