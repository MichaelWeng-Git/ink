"use client";

import { useEffect } from "react";

/**
 * Service-worker cleanup. We briefly shipped a network-first SW that
 * appears to break navigation on iOS PWA in standalone mode (user
 * reported "每当我切换页面，他就说 page could not load"). This
 * component now does the OPPOSITE of what its name suggests: it
 * actively un-registers any SW that's still installed on the device,
 * so the PWA goes back to browser-default fetch behavior.
 *
 * /sw.js itself is also a self-destruct stub (see public/sw.js). The
 * one-two punch: even if a user still has the old SW controlling
 * them, the new sw.js — fetched on next page load because browsers
 * always re-check /sw.js — unregisters itself.
 *
 * Headless.
 */
export default function SwRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    // Unregister any currently-installed SW. Idempotent — if there's
    // nothing registered, getRegistrations returns [].
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => false))))
      .then((results) => {
        if (results.some(Boolean)) {
          // Something was actually unregistered — nuke caches it might
          // have written so the next nav doesn't accidentally serve
          // stale assets out of CacheStorage.
          if (typeof caches !== "undefined") {
            caches.keys().then((keys) =>
              Promise.all(keys.map((k) => caches.delete(k))),
            ).catch(() => {});
          }
        }
      })
      .catch(() => {});
  }, []);

  return null;
}
