"use client";

import { useEffect, useState } from "react";

/**
 * Coin balance. Single integer in localStorage, broadcasts ink:wallet
 * on every change so subscribers (the Vault page, top-bar chip, etc.)
 * re-render. Synced through the cloud bundle (lib/sync.ts) so a fresh
 * device sign-in inherits the balance.
 *
 * Earned implicitly via:
 *   - streak.ts          → +10 per new day extended
 *   - game-plays.ts      → +3 per game tap (daily cap 30)
 *   - ink-rumble         → +20 per enemy newly cleared
 *   - progress.ts        → +1 per word first rated "good"
 *
 * Spent via spendCoins() — Vault subtracts to open packs.
 */

const KEY = "ink.wallet.v1";
const EVT = "ink:wallet";
// Per-day caps so users can't grind a single source forever.
const DAILY_CAP_KEY = "ink.wallet.caps.v1";

type Caps = { date: string; gamePlay: number };

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function readCoins(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function writeCoins(n: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, String(Math.max(0, Math.floor(n))));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

function readCaps(): Caps {
  if (typeof window === "undefined") return { date: todayStr(), gamePlay: 0 };
  try {
    const raw = window.localStorage.getItem(DAILY_CAP_KEY);
    if (!raw) return { date: todayStr(), gamePlay: 0 };
    const parsed = JSON.parse(raw) as Caps;
    if (parsed.date !== todayStr()) return { date: todayStr(), gamePlay: 0 };
    return parsed;
  } catch {
    return { date: todayStr(), gamePlay: 0 };
  }
}

function writeCaps(c: Caps): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(DAILY_CAP_KEY, JSON.stringify(c)); } catch {}
}

export function getCoins(): number {
  return readCoins();
}

/** Add coins. Returns the new balance.
 *
 *  Also fires `ink:wallet-earn` (in addition to the regular
 *  `ink:wallet`) so a global toast subscriber can pop "+N 金" when
 *  coins arrive from any source — streak, game tap, Rumble, lesson
 *  completion. Pass `silent: true` to skip the earn event when the
 *  CALLER has its own visual feedback for the credit (e.g. the
 *  lesson done screen's CoinRewardBurst chip) — that prevents the
 *  global toast from competing with the in-page chip and looking
 *  like it "pops up before" the done page itself.
 */
export function creditCoins(amount: number, opts?: { silent?: boolean }): number {
  if (amount <= 0) return readCoins();
  const next = readCoins() + Math.floor(amount);
  writeCoins(next);
  if (typeof window !== "undefined" && !opts?.silent) {
    try {
      window.dispatchEvent(
        new CustomEvent("ink:wallet-earn", { detail: { amount: Math.floor(amount), balance: next } }),
      );
    } catch {}
  }
  return next;
}

/** Variant with a per-day cap on a named source. Used by game-plays so
 *  repeatedly tapping a game tile can't farm coins. */
export function creditCoinsCapped(
  amount: number,
  source: "gamePlay",
  dailyMax: number,
): number {
  if (amount <= 0) return readCoins();
  const caps = readCaps();
  const used = caps[source] ?? 0;
  const allow = Math.max(0, Math.min(amount, dailyMax - used));
  if (allow <= 0) return readCoins();
  writeCaps({ ...caps, [source]: used + allow });
  return creditCoins(allow);
}

/**
 * Lesson-completion reward.
 *
 * Pays out a base + accuracy bonus the FIRST time a lesson is
 * finished, then a smaller "review" reward on every subsequent
 * replay. The whole thing is idempotent per lesson + day: replaying
 * the same lesson twice in one day doesn't double up the review
 * reward (otherwise lessons become a grinding farm).
 *
 *   - First clear: base 10 + floor(accuracy*10) → 10-20 coins.
 *   - Replay:      flat 2 coins (capped at once per lesson per day).
 *
 * Returns the breakdown so the caller can show "+15 coins · first
 * time bonus!" on the done screen.
 */
const LESSONS_KEY = "ink.wallet.lessons.v1";
type LessonRecord = { firstDone: string[]; lastReplay: Record<string, string> };

function readLessons(): LessonRecord {
  if (typeof window === "undefined") return { firstDone: [], lastReplay: {} };
  try {
    const raw = window.localStorage.getItem(LESSONS_KEY);
    if (!raw) return { firstDone: [], lastReplay: {} };
    const parsed = JSON.parse(raw) as Partial<LessonRecord>;
    return {
      firstDone: Array.isArray(parsed.firstDone) ? parsed.firstDone : [],
      lastReplay: parsed.lastReplay && typeof parsed.lastReplay === "object" ? parsed.lastReplay : {},
    };
  } catch {
    return { firstDone: [], lastReplay: {} };
  }
}

function writeLessons(r: LessonRecord): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(LESSONS_KEY, JSON.stringify(r)); } catch {}
}

export type LessonRewardResult = {
  /** Total coins credited this call. 0 if already paid today. */
  earned: number;
  /** Of `earned`, how many came from the first-clear bonus. */
  bonus: number;
  /** True if this is the first time this lesson was completed. */
  firstTime: boolean;
  /** Wallet balance after the credit. */
  balance: number;
};

export function creditLessonCompletion(
  lessonKey: string,
  correct: number,
  total: number,
): LessonRewardResult {
  const rec = readLessons();
  const accuracy = total > 0 ? Math.max(0, Math.min(1, correct / total)) : 0;
  const firstTime = !rec.firstDone.includes(lessonKey);
  const today = todayStr();

  let earned = 0;
  let bonus = 0;
  if (firstTime) {
    bonus = 10 + Math.floor(accuracy * 10); // 10..20
    earned = bonus;
    rec.firstDone.push(lessonKey);
    rec.lastReplay[lessonKey] = today;
  } else if (rec.lastReplay[lessonKey] !== today) {
    earned = 2;
    rec.lastReplay[lessonKey] = today;
  }

  if (earned > 0) {
    writeLessons(rec);
    // silent: the lesson done screen renders its OWN CoinRewardBurst
    // chip for this credit (see components/LessonSession.tsx). User:
    // "the award card pop up before the lesson end page pop up" — the
    // global toast was firing the instant phase flipped to "done",
    // before the cream Done screen had even rendered. Suppressing
    // here keeps the burst chip as the only visual.
    creditCoins(earned, { silent: true });
  }
  return { earned, bonus, firstTime, balance: readCoins() };
}

/** Spend coins atomically. Returns true on success, false if broke. */
export function spendCoins(amount: number): boolean {
  if (amount <= 0) return true;
  const cur = readCoins();
  if (cur < amount) return false;
  writeCoins(cur - Math.floor(amount));
  return true;
}

/** Sync layer helpers — bundle reads + restores. */
export function getWalletSnapshot(): number {
  return readCoins();
}
export function setWalletSnapshot(n: number): void {
  writeCoins(Math.max(0, Math.floor(n || 0)));
}
/** "Coins never decrease across devices" — take the max. */
export function mergeWallets(a: number | undefined, b: number | undefined): number {
  return Math.max(0, Math.floor(a ?? 0), Math.floor(b ?? 0));
}

/** Reactive hook. */
export function useCoins(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(readCoins());
    const refresh = () => setN(readCoins());
    window.addEventListener(EVT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return n;
}
