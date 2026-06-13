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
  // Guard on window (not just localStorage) — the body also calls
  // window.dispatchEvent, so this is the accurate SSR check.
  if (typeof window === "undefined") return;
  try {
    const p = read();
    p[id] = (p[id] ?? 0) + 1;
    localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new Event(EVT));
    // Coin credit MOVED to recordPlayCompletion() below. User reported:
    // "为什么我随便进一个游戏，还没开始玩，在结算页面就给我三个金币？
    //  应该是玩好之后再给才对". Tapping a tile to OPEN a game no longer
    // pays. Coins now arrive when the game's done-screen calls
    // recordPlayCompletion(id).
  } catch {}
}

/**
 * Credit the "you finished a play session" reward. Each game's done /
 * end screen should call this with its own id. Reuses the existing
 * "gamePlay" daily cap (30 coins/day) so the user still can't farm by
 * speed-running 20 games in a row. Idempotent against the cap; safe
 * to call from useEffect inside the done screen — once the cap is hit
 * it's a no-op.
 */
export function recordPlayCompletion(id: string): void {
  if (typeof window === "undefined") return;
  void import("@/lib/wallet")
    .then((m) => m.creditCoinsCapped(3, "gamePlay", 30))
    .catch(() => {});
  // Tick the Daily Quest "game" box (idempotent).
  void import("@/lib/daily-quest")
    .then((m) => m.markQuest("game"))
    .catch(() => {});
  // Reuse the play counter event so subscribers can refresh their
  // "you've played N times" stats based on completions, not opens.
  try { window.dispatchEvent(new Event(EVT)); } catch {}
  // We deliberately do NOT bump the per-game counter again — opens
  // already did that. Counting completions separately would risk
  // double-counting on the games that already call recordPlay.
  void id;
}

/** Sync support — get all plays as a plain object. */
export function getAllPlays(): Plays {
  return read();
}

/** Sync support — overwrite plays from a merged remote snapshot. Fires
 *  the same event recordPlay does so any subscribed UI refreshes. */
export function setAllPlays(plays: Plays): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(plays));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}
