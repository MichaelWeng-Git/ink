// ────────────────────────────────────────────────────────────────────
// SELF-DESTRUCT SERVICE WORKER
//
// The previous version of this file installed a network-first cache
// that, on iOS PWA in standalone mode, appears to be triggering the
// "This page couldn't load" error on every navigation. Until we can
// confirm the exact iOS bug, this version of sw.js exists solely to
// UNINSTALL any SW that's already on the user's device.
//
// What it does:
//   1. install        → skip the waiting room, activate immediately
//   2. activate       → claim all clients, delete every cache, unregister
//                       self. After this, the PWA behaves like there was
//                       never a service worker at all.
//   3. fetch          → no listener. Browser falls back to default
//                       network behavior. (We can't "passively" intercept
//                       and pass through; once a fetch listener is
//                       registered, every fetch goes through it. Better
//                       to just not register.)
//
// Once activated this file calls `registration.unregister()`. The
// browser drops the SW after the next page load. Subsequent visits
// the browser will fetch /sw.js fresh (which is THIS file again), it'll
// unregister again — harmless until SwRegister.tsx stops registering it.
// ────────────────────────────────────────────────────────────────────

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        await self.clients.claim();
        // Nuke every cache we ever created.
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
        // Unregister so we don't intercept future fetches.
        await self.registration.unregister();
        // Reload all controlled clients so they get a fresh (un-SW) page.
        const clients = await self.clients.matchAll({ type: "window" });
        for (const c of clients) {
          try {
            // c.navigate works in modern browsers; iOS Safari supports it
            // since 14. If it throws we still unregistered above — next
            // hard reload will be clean.
            // @ts-ignore
            if (typeof c.navigate === "function") c.navigate(c.url);
          } catch {}
        }
      } catch {}
    })(),
  );
});

// Passthrough fetch listener. Strictly speaking, omitting fetch
// makes the SW transparent to navigation. But some iOS Safari versions
// in PWA standalone mode show "page couldn't load" if a SW is registered
// without ANY fetch listener — they treat the absence as a broken SW.
// This explicit no-op listener tells the platform "I'm here and healthy,
// just defer everything to the network."
//
// We DO NOT call event.respondWith — that's the line that would make
// the SW actually intercept. Without it, the browser handles the fetch
// using its own cache + network logic, exactly as if no SW existed.
self.addEventListener("fetch", () => {
  // intentional no-op
});
