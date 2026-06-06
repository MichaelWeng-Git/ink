"use client";

/**
 * Ink Rumble level-clear tracker. Tiny localStorage shim — records
 * which enemy indices the player has beaten so the IntroScreen can
 * gate the path: level N+1 stays locked (gray, unclickable) until
 * level N is cleared.
 *
 * Per user: "先玩完前一单元才会解锁后一单元，所以后一单元先显灰色，
 * 等后面解锁了再恢复正常".
 *
 * Storage is just the *highest cleared index* — simple and sufficient.
 * 0 means "none cleared yet → only level 0 unlocked". n means
 * "levels 0..n cleared → levels 0..n+1 unlocked".
 */

const KEY = "ink.rumble.cleared.v1";
const EVT = "ink:rumble-cleared";

function read(): number {
  if (typeof window === "undefined") return -1;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return -1;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : -1;
  } catch {
    return -1;
  }
}

function write(n: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, String(n));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

/** Highest enemy index the player has cleared (-1 = none). */
export function highestCleared(): number {
  return read();
}

/** First index that's still locked (= highestCleared + 2). */
export function highestUnlocked(): number {
  // Index 0 is always playable. After clearing N, N+1 unlocks.
  return Math.max(0, read() + 1);
}

/** Mark level `idx` as cleared. No-op if already past it. Rewards 20
 *  Vault coins on a genuinely NEW clear (not on a re-play). */
export function markCleared(idx: number): void {
  const cur = read();
  if (idx > cur) {
    write(idx);
    if (typeof window !== "undefined") {
      void import("@/lib/wallet").then((m) => m.creditCoins(20)).catch(() => {});
    }
  }
}

/** Subscribe to changes — list view re-renders when a clear lands. */
export function subscribe(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVT, listener);
  return () => window.removeEventListener(EVT, listener);
}
