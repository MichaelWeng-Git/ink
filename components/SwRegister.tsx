"use client";

import { useEffect } from "react";

/**
 * Service-worker registration — v2 conservative offline cache.
 *
 * See public/sw.js for the policy. Summary: caches ONLY static
 * assets (.js / .css / .woff2 / images). Navigation, API, and
 * cross-origin pass through untouched. The original v1 SW broke
 * iOS PWA navigation; v2 was rewritten to be incapable of doing so.
 *
 * KILL SWITCH: this component is NOT mounted in app/layout.tsx by
 * default — the comment around its old usage explicitly says
 * "temporarily disabled". To enable v2 offline support:
 *   1. Add <SwRegister /> back to app/layout.tsx
 *   2. Test on a real iPhone (Safari → "Add to Home Screen") that
 *      navigation between /today / /game / /momo still works
 *   3. If you see any "page couldn't load" → IMMEDIATELY revert by
 *      removing <SwRegister /> from layout AND bumping CACHE_NAME in
 *      public/sw.js so the new SW kicks the old one out
 *
 * Headless.
 */
export default function SwRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    // Register the v2 SW. The browser dedupes — calling register
    // every page load is fine.
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        // Update check on each page load — silent. If a new SW is
        // waiting we let the next navigation pick it up (cleaner than
        // forcing a refresh mid-session, which can lose unsaved
        // state in Mò Mò / lesson flows).
        reg.update().catch(() => {});
      })
      .catch(() => {
        // Registration failed — probably bad scope or bad MIME. Fail
        // silent; the app works fine without a SW.
      });
  }, []);

  return null;
}
