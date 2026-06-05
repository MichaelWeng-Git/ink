"use client";

/**
 * Dead-simple per-game play counter in localStorage. Powers the "how
 * much you've played this" stat on the /game cards. Recorded when the
 * user taps a game card to open it.
 */
const KEY = "ink.game.plays.v1";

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
  } catch {}
}
