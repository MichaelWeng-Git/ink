"use client";

import { useEffect, useState } from "react";

/**
 * Daily streak — counts consecutive days the user has logged any
 * "study activity" (finishing a lesson, completing a review session,
 * etc.). Stored in localStorage keyed by date.
 *
 * Rules:
 *   - "Today" advances the streak; activity TODAY does not reset.
 *   - If yesterday was logged, today's first activity extends the
 *     streak. If yesterday was missed, streak resets to 1.
 *   - Multiple activities on the same day count as one.
 *
 * Activity is recorded via `recordActivity()`. The streak count is
 * read via `getStreak()` or the `useStreak()` hook for reactive UI.
 *
 * No server sync yet — Streak lives on device. (Easy to push to
 * Supabase later if we want cross-device.)
 */

const KEY = "ink.streak.v1";
const EVT = "ink:streak";
const FREEZE_KEY = "ink.streak.freezes.v1";

type Stored = {
  /** YYYY-MM-DD strings, sorted ascending, ONLY recent dates kept. */
  days: string[];
};

type FreezeStore = {
  /** How many unused freeze cards the user owns. Each consumes 1
   *  freeze and patches one missed day so the chain doesn't break. */
  count: number;
  /** YYYY-MM-DD strings of days that were auto-protected by an
   *  applied freeze. We treat these as if the user logged activity
   *  when computing the streak. */
  protected: string[];
};

function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dateAddDays(base: string, n: number): string {
  const [y, m, d] = base.split("-").map((s) => parseInt(s, 10));
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function read(): Stored {
  if (typeof window === "undefined") return { days: [] };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { days: [] };
    const parsed = JSON.parse(raw) as Stored;
    if (!Array.isArray(parsed.days)) return { days: [] };
    return parsed;
  } catch {
    return { days: [] };
  }
}

function write(s: Stored) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

// ─── Freeze cards ─────────────────────────────────────────────────
// Duolingo-style "streak freeze": users can buy these from the Vault
// (50 coins each) and the next time they miss a day, one is consumed
// automatically and the chain stays alive. The protected date is
// recorded so subsequent `getStreakState()` calls treat it as logged.

function readFreezes(): FreezeStore {
  if (typeof window === "undefined") return { count: 0, protected: [] };
  try {
    const raw = window.localStorage.getItem(FREEZE_KEY);
    if (!raw) return { count: 0, protected: [] };
    const parsed = JSON.parse(raw) as Partial<FreezeStore>;
    return {
      count: Math.max(0, Math.floor(parsed.count ?? 0)),
      protected: Array.isArray(parsed.protected) ? parsed.protected : [],
    };
  } catch {
    return { count: 0, protected: [] };
  }
}

function writeFreezes(f: FreezeStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FREEZE_KEY, JSON.stringify(f));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

export function getFreezeCount(): number {
  return readFreezes().count;
}

/** Add freezes to inventory — called by Vault purchase. Returns new
 *  total. Capped at 3 so the user can't stockpile and never actually
 *  practise; "streak insurance" not "permanent free pass". */
export function grantFreeze(n: number = 1): number {
  const f = readFreezes();
  f.count = Math.min(3, f.count + Math.max(0, Math.floor(n)));
  writeFreezes(f);
  return f.count;
}

/** Apply freezes lazily — called inside getStreakState() before
 *  computing. Walks back day by day; for each missed day that breaks
 *  the chain, consumes a freeze if available + marks the day as
 *  protected. Returns the protected dates so they count toward the
 *  chain in the caller. */
function applyPendingFreezes(loggedDays: Set<string>): Set<string> {
  if (typeof window === "undefined") return new Set();
  const f = readFreezes();
  const today = todayStr();
  const protectedSet = new Set(f.protected);
  // If yesterday is logged OR today is logged OR yesterday is already
  // protected, no break to repair yet.
  let cursor = dateAddDays(today, -1);
  let needRepairs = 0;
  // Look back up to 7 days for unrepaired gaps.
  for (let i = 0; i < 7; i++) {
    if (loggedDays.has(cursor) || protectedSet.has(cursor)) break;
    needRepairs++;
    cursor = dateAddDays(cursor, -1);
  }
  if (needRepairs === 0 || f.count === 0) {
    return protectedSet;
  }
  // Consume freezes from newest gap backward (so the protection
  // patch keeps the chain reaching today). Each freeze covers one day.
  const applied: string[] = [];
  let day = dateAddDays(today, -1);
  let remaining = Math.min(needRepairs, f.count);
  while (remaining > 0) {
    if (!loggedDays.has(day) && !protectedSet.has(day)) {
      applied.push(day);
      protectedSet.add(day);
      remaining--;
    }
    day = dateAddDays(day, -1);
  }
  if (applied.length > 0) {
    writeFreezes({
      count: f.count - applied.length,
      protected: [...f.protected, ...applied].slice(-60),
    });
    // User: "#7 Streak 冻结卡用了就弹通知" — until now, freezes were
    // consumed silently. The user buys them from the Vault, then a
    // day later they DO save the streak but the user has no idea it
    // happened. Fire an event so a global listener can pop a toast.
    if (typeof window !== "undefined") {
      try {
        window.dispatchEvent(
          new CustomEvent("ink:streak-freeze-used", {
            detail: { count: applied.length, remaining: f.count - applied.length },
          }),
        );
      } catch {}
    }
  }
  return protectedSet;
}

/** Sync layer hooks — read the raw streak record, merge two records by
 *  union of their day-sets, then write the merged days back. Lets the
 *  cloud-sync bundle carry "I studied on these dates" across devices
 *  so signing in on a new phone preserves the user's run. */
/** Streak record now ALSO carries the freeze inventory. Before this,
 *  freezes were device-local only — buy 2 freezes on phone A, sign in
 *  on phone B, and they were gone (and worse, a later push from B
 *  could clobber A's record). Carrying `freezes` in the same record
 *  keeps the purchase + the protected dates in the cloud bundle. */
export type StreakSyncRecord = {
  days: string[];
  freezes?: { count: number; protected: string[] };
};

export function getStreakRecord(): StreakSyncRecord {
  return { ...read(), freezes: readFreezes() };
}

export function setStreakRecord(record: StreakSyncRecord): void {
  // De-dupe + sort just in case a remote sneaks in stale entries.
  const set = new Set(record.days);
  const merged = Array.from(set).sort();
  write({ days: merged.slice(-400) });
  if (record.freezes) {
    writeFreezes({
      count: Math.max(0, Math.min(3, Math.floor(record.freezes.count ?? 0))),
      protected: Array.isArray(record.freezes.protected)
        ? record.freezes.protected.slice(-60)
        : [],
    });
  }
}

export function mergeStreakRecords(
  a: StreakSyncRecord | undefined,
  b: StreakSyncRecord | undefined,
): StreakSyncRecord {
  const set = new Set<string>();
  for (const d of a?.days ?? []) set.add(d);
  for (const d of b?.days ?? []) set.add(d);
  // Freezes: count takes the MAX (same "never decrease across
  // devices" rule as the wallet), protected dates take the union —
  // a day patched on either device stays patched.
  const protectedSet = new Set<string>();
  for (const d of a?.freezes?.protected ?? []) protectedSet.add(d);
  for (const d of b?.freezes?.protected ?? []) protectedSet.add(d);
  return {
    days: Array.from(set).sort().slice(-400),
    freezes: {
      count: Math.min(
        3,
        Math.max(a?.freezes?.count ?? 0, b?.freezes?.count ?? 0),
      ),
      protected: Array.from(protectedSet).sort().slice(-60),
    },
  };
}

/** Streak state — separates the chain LENGTH from whether today is
 *  already secured. UI uses both: length drives the number, litToday
 *  drives the colour. User feedback: "如果昨天打卡了，昨天是 1，今天
 *  还没打卡，那个火花应该是 1 且是灰色的；如果今天打卡了，那就应该
 *  是 2 彩色的". The old `getStreak()` only counted while today was
 *  logged, so it dropped to 0 the moment midnight rolled over, even
 *  when yesterday was logged — that's the "为什么从 0 开始" the user
 *  saw. */
export type StreakState = {
  /** Days in the live chain — includes today if logged, else falls
   *  back to yesterday's chain (still alive, but unprotected). */
  count: number;
  /** True iff today is already in the logged-days set. Drives the
   *  chip colour: lit (cinnabar) vs. grey. */
  litToday: boolean;
  /** True when the chain is fully broken — last logged day is 2+
   *  days ago. count is 0 in this state. */
  broken: boolean;
};

export function getStreakState(): StreakState {
  const { days } = read();
  if (days.length === 0) return { count: 0, litToday: false, broken: true };
  const loggedSet = new Set(days);
  // Pull in any auto-applied freeze protections — these days count
  // as logged for chain-walk purposes. Applied lazily so the user
  // doesn't have to do anything; missing a day just consumes 1
  // freeze if they have any.
  const protectedSet = applyPendingFreezes(loggedSet);
  const set = new Set<string>([...loggedSet, ...protectedSet]);
  const today = todayStr();
  const yesterday = dateAddDays(today, -1);

  // Anchor: walk backward from today (if logged) or yesterday (if
  // logged or protected). If neither, the chain is officially broken.
  let cursor: string;
  let litToday: boolean;
  if (loggedSet.has(today)) {
    cursor = today;
    litToday = true;
  } else if (set.has(yesterday)) {
    cursor = yesterday;
    litToday = false;
  } else {
    return { count: 0, litToday: false, broken: true };
  }

  let count = 0;
  while (set.has(cursor)) {
    count += 1;
    cursor = dateAddDays(cursor, -1);
  }
  return { count, litToday, broken: false };
}

/** Legacy: returns just the chain count. Kept so any future callers
 *  that only need a number don't break. The reactive UI now uses
 *  `useStreakState()` for the lit-today colour. */
export function getStreak(): number {
  return getStreakState().count;
}

/** Record activity for today. Returns the new streak count. Awards
 *  10 Vault coins the FIRST time a new day is logged, so the daily
 *  habit loop pays for itself. */
export function recordActivity(): number {
  const s = read();
  const today = todayStr();
  if (s.days[s.days.length - 1] !== today) {
    s.days.push(today);
    if (s.days.length > 400) s.days = s.days.slice(-400);
    write(s);
    // Dynamic import to avoid a hard cycle (streak ↔ wallet) at module
    // load time. wallet.ts is client-only so we gate on typeof window.
    if (typeof window !== "undefined") {
      void import("@/lib/wallet").then((m) => m.creditCoins(10)).catch(() => {});
    }
  }
  return getStreak();
}

/** Reactive hook — re-renders when streak changes elsewhere. */
export function useStreak(): number {
  return useStreakState().count;
}

/** Reactive hook returning the full streak state (count + lit-today
 *  + broken). Used by StreakChip to colour the flame correctly. */
export function useStreakState(): StreakState {
  const [s, setS] = useState<StreakState>({ count: 0, litToday: false, broken: true });
  useEffect(() => {
    setS(getStreakState());
    const handler = () => setS(getStreakState());
    window.addEventListener(EVT, handler);
    window.addEventListener("storage", handler);
    // Recompute on focus — covers the case where the user left the tab
    // open overnight and crossed midnight (today switches over).
    window.addEventListener("focus", handler);
    return () => {
      window.removeEventListener(EVT, handler);
      window.removeEventListener("storage", handler);
      window.removeEventListener("focus", handler);
    };
  }, []);
  return s;
}
