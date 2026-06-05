"use client";

/**
 * Dead-simple per-game play counter in localStorage. Powers the "how
 * much you've played this" stat on the /game cards. Recorded when the
 * user taps a game card to open it.
 */
const KEY = "ink.game.plays.v1";
const EVT = "ink:game-plays";

type Plays = Record<string, number>;

function read(): Plays {
  if (typeof localStorage === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Plays;
  } catch {
    return {};
  }
}

export function getPlays(id: string): number {
  return read()[id] ?? 0;
}

export function allPlays(): Plays {
  return read();
}

export function recordPlay(id: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    const p = read();
    p[id] = (p[id] ?? 0) + 1;
    localStorage.setItem(KEY, JSON.stringify(p));
    // Notify subscribers (sync layer reads this to push counts to the
    // cloud so play counts survive a re-login on a new device).
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

/** Sync support — get all plays as a plain object. */
export function getAllPlays(): Plays {
  return read();
}

/** Sync support — overwrite plays from a merged remote snapshot. Fires
 *  the same event recordPlay does so any subscribed UI refreshes. */
export function setAllPlays(plays: Plays): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(plays));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}
