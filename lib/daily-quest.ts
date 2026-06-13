"use client";

import { useEffect, useState } from "react";

/**
 * Daily Quest — the "what do I do today" loop.
 *
 * Three tasks, reset at local midnight:
 *   lesson — finish any lesson        (marked by LessonSession)
 *   game   — finish any game session  (marked by recordPlayCompletion)
 *   momo   — exchange a turn with Mò Mò (marked by MomoLive send)
 *
 * Completing all three unlocks a one-tap CLAIM for +15 金. The claim
 * goes through the normal creditCoins (non-silent) so the global
 * "+15 金" toast fires — the user gets the same dopamine hit as any
 * other earn.
 *
 * Storage: one localStorage record keyed by date. Anything from a
 * previous day is discarded on read, so midnight rollover is free.
 * Device-local by design (like the daily game-play caps) — quests are
 * a daily habit loop, not cross-device progress.
 */

const KEY = "ink.quest.v1";
const EVT = "ink:quest";

export type QuestId = "lesson" | "game" | "momo";

export type QuestState = {
  date: string;
  lesson: boolean;
  game: boolean;
  momo: boolean;
  claimed: boolean;
};

export const QUEST_REWARD = 15;

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function empty(): QuestState {
  return { date: todayStr(), lesson: false, game: false, momo: false, claimed: false };
}

export function readQuest(): QuestState {
  if (typeof window === "undefined") return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Partial<QuestState>;
    if (parsed.date !== todayStr()) return empty();
    return {
      date: todayStr(),
      lesson: !!parsed.lesson,
      game: !!parsed.game,
      momo: !!parsed.momo,
      claimed: !!parsed.claimed,
    };
  } catch {
    return empty();
  }
}

function write(q: QuestState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(q));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

/** Mark one task done. Idempotent — safe to call on every completion. */
export function markQuest(id: QuestId): void {
  if (typeof window === "undefined") return;
  const q = readQuest();
  if (q[id]) return;
  q[id] = true;
  write(q);
}

export function questComplete(q: QuestState): boolean {
  return q.lesson && q.game && q.momo;
}

/** Claim the daily reward. Returns false if not complete / already
 *  claimed. Credits coins NON-silently so the global toast pops. */
export function claimQuest(): boolean {
  const q = readQuest();
  if (!questComplete(q) || q.claimed) return false;
  q.claimed = true;
  write(q);
  void import("@/lib/wallet").then((m) => m.creditCoins(QUEST_REWARD));
  return true;
}

/** Reactive hook for the /today card. */
export function useQuest(): QuestState {
  const [q, setQ] = useState<QuestState>(empty());
  useEffect(() => {
    setQ(readQuest());
    const refresh = () => setQ(readQuest());
    window.addEventListener(EVT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return q;
}
