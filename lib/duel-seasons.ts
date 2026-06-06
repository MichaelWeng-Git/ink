"use client";

/**
 * Monthly Duel seasons + medals.
 *
 * User spec: "每个月是一个 season，会有一个排行榜。每完成一局就有
 * 积分，月底根据排名高低，前三名可以获得奖章. 有参与对战的就有参与
 * 奖". Apple-Watch-style badges, all stored under /profile/medals.
 *
 * Storage shape:
 *   {
 *     currentKey: "2026-06",
 *     current: { matches, won, lost, draw },
 *     history: [
 *       { key: "2026-05", matches, won, lost, draw, badge: "participation" | "gold" | "silver" | "bronze" },
 *       ...
 *     ]
 *   }
 *
 * When a match lands AND the current month no longer matches the
 * stored key, the previous month is rolled into history with whatever
 * badge it earned (participation today; gold/silver/bronze need the
 * server leaderboard, that's a v2 hook).
 */

import { useEffect, useState } from "react";

const KEY = "ink.duel.seasons.v1";
const EVT = "ink:duel-seasons";

export type SeasonTally = {
  matches: number;
  won: number;
  lost: number;
  draw: number;
};

export type SeasonBadge = "gold" | "silver" | "bronze" | "participation";

export type ArchivedSeason = SeasonTally & {
  /** "YYYY-MM" — the calendar month this snapshot represents. */
  key: string;
  /** Whatever medal this month was awarded at rollover. */
  badge: SeasonBadge;
};

export type Stored = {
  currentKey: string;
  current: SeasonTally;
  history: ArchivedSeason[];
};

const EMPTY_TALLY: SeasonTally = { matches: 0, won: 0, lost: 0, draw: 0 };

export function currentMonthKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function read(): Stored {
  if (typeof window === "undefined") {
    return { currentKey: currentMonthKey(), current: { ...EMPTY_TALLY }, history: [] };
  }
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      return { currentKey: currentMonthKey(), current: { ...EMPTY_TALLY }, history: [] };
    }
    const parsed = JSON.parse(raw) as Stored;
    return {
      currentKey: parsed.currentKey ?? currentMonthKey(),
      current: parsed.current ?? { ...EMPTY_TALLY },
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return { currentKey: currentMonthKey(), current: { ...EMPTY_TALLY }, history: [] };
  }
}

function write(s: Stored): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

/** If the current key is stale, roll the open month into history and
 *  reset the current bucket. */
function rolloverIfNeeded(s: Stored): Stored {
  const now = currentMonthKey();
  if (s.currentKey === now) return s;
  const archived: ArchivedSeason[] = s.history.slice();
  if (s.current.matches > 0) {
    archived.unshift({
      ...s.current,
      key: s.currentKey,
      // Without a server leaderboard we can only honour the
      // participation badge at rollover. Top-3 medals land when the
      // server slice arrives.
      badge: "participation",
    });
  }
  return {
    currentKey: now,
    current: { ...EMPTY_TALLY },
    history: archived.slice(0, 48), // cap at 4 years
  };
}

/** Called by duel-tier.recordResult after the wins/losses tally is
 *  written. Increments this month's counters. */
export function recordSeasonMatch(result: "win" | "loss" | "draw"): void {
  const rolled = rolloverIfNeeded(read());
  const next: Stored = {
    ...rolled,
    current: {
      matches: rolled.current.matches + 1,
      won:  rolled.current.won  + (result === "win"  ? 1 : 0),
      lost: rolled.current.lost + (result === "loss" ? 1 : 0),
      draw: rolled.current.draw + (result === "draw" ? 1 : 0),
    },
  };
  write(next);
}

/** Server-leaderboard hook (future). Mark a specific past month as
 *  gold / silver / bronze. No-op if that month isn't in history yet. */
export function awardSeasonBadge(monthKey: string, badge: SeasonBadge): void {
  const s = read();
  const idx = s.history.findIndex((h) => h.key === monthKey);
  if (idx < 0) return;
  const next = { ...s, history: s.history.slice() };
  next.history[idx] = { ...next.history[idx], badge };
  write(next);
}

/** Reactive hook. Auto-rolls over if a month boundary has passed since
 *  the last read so the UI always reflects "current vs past". */
export function useDuelSeasons(): Stored {
  const [state, setState] = useState<Stored>(() => rolloverIfNeeded(read()));
  useEffect(() => {
    const refresh = () => setState(rolloverIfNeeded(read()));
    refresh();
    window.addEventListener(EVT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return state;
}

/** Pretty month label — "June 2026" / "May 2026". */
export function monthLabel(key: string): string {
  const [y, m] = key.split("-");
  const idx = Math.max(0, Math.min(11, parseInt(m, 10) - 1));
  const NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${NAMES[idx]} ${y}`;
}
