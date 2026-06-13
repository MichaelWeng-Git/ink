// Server-side rate limiter for the AI-backed API routes.
//
// Why: every route under /api/{momo,tts,transcribe,identify,score}
// spends real money per call (Claude / OpenAI tokens). Before this,
// nothing stopped a script from hammering /api/momo in a loop and
// draining the API budget overnight.
//
// Design: fixed-window counter per (route, client-IP) held in module
// memory. On Vercel each warm lambda instance keeps its own map, so
// the cap is per-instance — a determined attacker spread across many
// cold starts can exceed the nominal number. That's accepted: this is
// a cost fuse against casual abuse and runaway client bugs, not a
// hard security boundary. Upgrading to Upstash/Redis later only means
// swapping the map for a remote INCR — the call sites stay the same.

type Window = { start: number; count: number };

const WINDOW_MS = 60_000;

// route → ip → window. Pruned lazily on each hit.
const buckets = new Map<string, Map<string, Window>>();

function clientIp(req: Request): string {
  // Vercel sets x-forwarded-for; first hop is the real client.
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Returns true if this request is allowed, false if the caller has
 * exceeded `max` requests in the current 60s window for `route`.
 *
 *   if (!rateLimit(req, "momo", 20)) return tooMany();
 */
export function rateLimit(req: Request, route: string, max: number): boolean {
  const ip = clientIp(req);
  let perRoute = buckets.get(route);
  if (!perRoute) {
    perRoute = new Map();
    buckets.set(route, perRoute);
  }
  const now = Date.now();
  const w = perRoute.get(ip);
  if (!w || now - w.start >= WINDOW_MS) {
    // New window. Also a cheap moment to stop unbounded map growth:
    // if this route has accumulated many stale IPs, sweep them.
    if (perRoute.size > 5_000) {
      for (const [k, v] of perRoute) {
        if (now - v.start >= WINDOW_MS) perRoute.delete(k);
      }
    }
    perRoute.set(ip, { start: now, count: 1 });
    return true;
  }
  w.count += 1;
  return w.count <= max;
}

/** Standard 429 payload so every route answers the same way. */
export function tooManyResponse(): Response {
  return new Response(
    JSON.stringify({ error: "Too many requests — wait a minute and retry." }),
    {
      status: 429,
      headers: { "content-type": "application/json", "retry-after": "60" },
    },
  );
}
