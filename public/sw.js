/* KanaFlick service worker — hand-rolled for Next.js App Router.
 * Strategy:
 *   - pages: network-first, cached copy fallback, then /offline
 *   - RSC payloads: network-first with cache fallback (keeps client navigation offline-friendly)
 *   - /_next/static: cache-first (content-hashed, immutable)
 *   - images, fonts, words.json, icons: stale-while-revalidate
 *   - OG images and API routes are never cached here.
 */

const VERSION = "v1.2.0";
const STATIC_CACHE = `kanaflick-static-${VERSION}`;
const PAGE_CACHE = `kanaflick-pages-${VERSION}`;
const OFFLINE_URL = "/offline";

const PRECACHE = [
  "/",
  "/play",
  "/ranks",
  "/install",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/assets/sunset.jpg",
  "/data/words.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGE_CACHE).then(async (cache) => {
      // addAll fails as a unit; fetch individually so one hiccup cannot abort install.
      await Promise.allSettled(
        PRECACHE.map(async (url) => {
          const response = await fetch(url, { cache: "reload" });
          if (response && response.ok) await cache.put(url, response);
        }),
      );
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("kanaflick-") && key !== STATIC_CACHE && key !== PAGE_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function isCacheable(response) {
  return Boolean(response) && response.ok && response.type === "basic";
}

async function putInCache(cacheName, request, response) {
  if (!isCacheable(response)) return;
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
  } catch {
    // Quota or opaque response: ignore.
  }
}

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    if (isCacheable(response)) {
      const copy = response.clone();
      void putInCache(PAGE_CACHE, request, copy);
    }
    return response;
  } catch {
    const url = new URL(request.url);
    const cached = await caches.match(request) ||
      (url.pathname === "/play" && !url.searchParams.has("ghost") ? await caches.match("/play") : undefined);
    if (cached) return cached;
    const offline = await caches.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response("<h1>You are offline</h1><p>KanaFlick will be back when you reconnect.</p>", {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

async function networkFirstRsc(request) {
  try {
    const response = await fetch(request);
    if (isCacheable(response)) {
      const copy = response.clone();
      void putInCache(PAGE_CACHE, request, copy);
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    return Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (isCacheable(response)) {
    const copy = response.clone();
    void putInCache(STATIC_CACHE, request, copy);
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const network = fetch(request)
    .then(async (response) => {
      if (isCacheable(response)) {
        const copy = response.clone();
        await putInCache(STATIC_CACHE, request, copy);
      }
      return response;
    })
    .catch(() => null);

  if (cached) return cached;
  const response = await network;
  return response || Response.error();
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname.endsWith("/opengraph-image") || url.pathname.endsWith("/twitter-image")) return;
  if (request.headers.has("range")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
    return;
  }

  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith(networkFirstRsc(request));
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (
    url.pathname.startsWith("/_next/image") ||
    url.pathname.startsWith("/_next/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/data/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
