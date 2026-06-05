"use client";

/**
 * Tiny pub/sub for "where is sync right now?" so any chrome (top bar,
 * settings, profile) can show real-time feedback. Previously `sync.ts`
 * just `console.error`'d failures and silently succeeded — the user had
 * no way to know whether their data was in the cloud or not. That's the
 * single biggest reason the login flow didn't feel like a "real system."
 *
 * State machine:
 *   idle    → no sync attempted yet this session (or signed out)
 *   pulling → fetching remote bundle (initial pull after sign-in)
 *   pushing → pushing local changes upstream (debounced)
 *   synced  → most recent attempt succeeded (with `at` timestamp)
 *   error   → most recent attempt failed (with `message`)
 *   offline → navigator.onLine === false, push deferred
 */

export type SyncState =
  | { kind: "idle" }
  | { kind: "pulling" }
  | { kind: "pushing" }
  | { kind: "synced"; at: number }
  | { kind: "error"; message: string; at: number }
  | { kind: "offline" };

const EVENT = "ink:sync-status";

let current: SyncState = { kind: "idle" };

export function getSyncStatus(): SyncState {
  return current;
}

export function setSyncStatus(next: SyncState): void {
  current = next;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<SyncState>(EVENT, { detail: next }));
  }
}

export function onSyncStatus(cb: (s: SyncState) => void): () => void {
  if (typeof window === "undefined") return () => {};
  // Fire current immediately so subscribers don't render with stale "idle"
  // before the next event arrives.
  cb(current);
  const handler = (e: Event) => {
    const ce = e as CustomEvent<SyncState>;
    cb(ce.detail);
  };
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
