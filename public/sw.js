// ────────────────────────────────────────────────────────────────────
// CONSERVATIVE OFFLINE-CAPABLE SW (v2)
//
// History: v1 was a "network-first for everything" SW that broke iOS
// PWA navigation ("This page couldn't load" every nav). v1.5 was a
// self-destruct stub.
//
// v2 is intentionally minimal — the smallest SW that adds value
// without risk of repeating the iOS disaster:
//
//   • Navigation requests (HTML)      → ALWAYS network. Never cached.
//                                       This is the line v1 crossed.
//   • API routes (/api/*)             → ALWAYS network. Auth, Mò Mò,
//                                       Lens, etc. must not be cached.
//   • Same-origin static assets       → cache-first with network
//     (.js, .css, .woff2, images,       fallback. Hashed filenames
//     manifest.json)                    mean updates are automatic.
//   • Cross-origin                    → pass-through, never touch.
//
// Cache versioning: bump CACHE_NAME when you ship a deploy that has
// to invalidate everything. Old caches are deleted on activate.
//
// To enable: wire <SwRegister /> into app/layout.tsx. v2 ships as a
// no-op file until that happens (browsers only run SWs that get
// registered).
// ────────────────────────────────────────────────────────────────────

const CACHE_NAME = "ink-static-v2";

// File extensions / patterns we are willing to cache. Everything else
// stays untouched. Conservative on purpose — if it's not in this list,
// the browser handles it.
const STATIC_EXTENSIONS = /\.(?:js|css|woff2?|ttf|otf|png|jpg|jpeg|webp|svg|ico|gif|json)$/i;

self.addEventListener("install", (event) => {
  // No precache — too easy to get wrong (hash a stale URL → install
  // fails → SW never activates). Caching happens lazily as the user
  // browses. Skip waiting so an updated SW takes over the next nav.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Delete any caches that aren't us. Covers v1.x leftovers AND
      // future version bumps.
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // 1. Never touch non-GET — POST/PUT/DELETE are mutations.
  if (request.method !== "GET") return;

  // 2. Never touch navigation / HTML. v1 broke iOS by doing this.
  //    Letting the browser handle navigation is the safe default.
  if (request.mode === "navigate") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return; // malformed URL — let browser handle it
  }

  // 3. Same-origin only. Don't try to cache CDN / Supabase / Anthropic
  //    responses — different cache semantics, possible CORS pitfalls,
  //    and we don't gain much.
  if (url.origin !== self.location.origin) return;

  // 4. Never cache API responses. Auth state + LLM streams must never
  //    be served from cache.
  if (url.pathname.startsWith("/api/")) return;

  // 5. Static assets only. If the pathname doesn't match a static
  //    extension we know how to cache, get out of the way.
  if (!STATIC_EXTENSIONS.test(url.pathname)) return;

  // Cache-first with network fallback. Network failures fall back to
  // whatever's in the cache. Successful network responses are mirrored
  // into the cache for next time.
  event.respondWith(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) {
          // Refresh in the background — stale-while-revalidate-lite.
          // Don't block the response on this.
          event.waitUntil(
            fetch(request)
              .then((res) => {
                if (res && res.ok) cache.put(request, res.clone());
              })
              .catch(() => {}),
          );
          return cached;
        }
        const res = await fetch(request);
        if (res && res.ok) cache.put(request, res.clone());
        return res;
      } catch {
        // Network failed AND nothing in cache — let it propagate.
        // The browser will show its native offline page; we don't try
        // to be cleverer than that.
        return Response.error();
      }
    })(),
  );
});
