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

/** Add coins. Returns the new balance. */
export function creditCoins(amount: number): number {
  if (amount <= 0) return readCoins();
  const next = readCoins() + Math.floor(amount);
  writeCoins(next);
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
