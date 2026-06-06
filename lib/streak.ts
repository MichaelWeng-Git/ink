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

type Stored = {
  /** YYYY-MM-DD strings, sorted ascending, ONLY recent dates kept. */
  days: string[];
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

/** Sync layer hooks — read the raw streak record, merge two records by
 *  union of their day-sets, then write the merged days back. Lets the
 *  cloud-sync bundle carry "I studied on these dates" across devices
 *  so signing in on a new phone preserves the user's run. */
export function getStreakRecord(): { days: string[] } {
  return read();
}

export function setStreakRecord(record: { days: string[] }): void {
  // De-dupe + sort just in case a remote sneaks in stale entries.
  const set = new Set(record.days);
  const merged = Array.from(set).sort();
  write({ days: merged.slice(-400) });
}

export function mergeStreakRecords(
  a: { days: string[] } | undefined,
  b: { days: string[] } | undefined,
): { days: string[] } {
  const set = new Set<string>();
  for (const d of a?.days ?? []) set.add(d);
  for (const d of b?.days ?? []) set.add(d);
  return { days: Array.from(set).sort().slice(-400) };
}

/** Walk backward from today through consecutive days present in `days`. */
export function getStreak(): number {
  const { days } = read();
  if (days.length === 0) return 0;
  const set = new Set(days);
  let count = 0;
  let cursor = todayStr();
  while (set.has(cursor)) {
    count += 1;
    cursor = dateAddDays(cursor, -1);
  }
  return count;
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
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(getStreak());
    const handler = () => setN(getStreak());
    window.addEventListener(EVT, handler);
    window.addEventListener("storage", handler);
    // Also recompute on focus — covers the case where the user left
    // the tab open overnight and crossed midnight.
    window.addEventListener("focus", handler);
    return () => {
      window.removeEventListener(EVT, handler);
      window.removeEventListener("storage", handler);
      window.removeEventListener("focus", handler);
    };
  }, []);
  return n;
}
