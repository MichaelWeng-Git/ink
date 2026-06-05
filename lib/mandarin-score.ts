"use client";

// 中文力 · Mandarin Power score — a single 0-2000 number summarizing where a
// learner stands. Designed for friendly peer comparison: we show the cohort
// average (everyone at the same HSK level) rather than a leaderboard rank, so
// players behind their friends still get a concrete goal without feeling small.

import { read, type Progress } from "@/lib/progress";
import { readPlacement } from "@/lib/placement";
import type { HSKCourseLevel } from "@/lib/hsk-courses";

export type ScoreBreakdown = {
  vocab: number;       // 0–800 — words mastered
  accuracy: number;    // 0–400 — recent quiz accuracy
  streak: number;      // 0–200 — consecutive days
  level: number;       // 0–400 — HSK level unlocked
  consistency: number; // 0–200 — days active in the last 30
  total: number;       // 0–2000
};

const SNAPSHOT_KEY = "ink.mandarin-score.snapshots.v1";

// ── Cohort baselines ─────────────────────────────────────────────
// Approximate target scores at each HSK level. Tuned so that someone who has
// just unlocked a level sits a bit below the cohort average; someone who is
// comfortably operating at the level sits at or above it.
// Score caps grow with level since HSK 5-9 unlock more vocab and the level
// component pays out more (up to 900 points at HSK 9 → see computeScoreFrom).
const COHORT: Record<HSKCourseLevel, { mean: number; sd: number }> = {
  1: { mean: 450,  sd: 200 },
  2: { mean: 800,  sd: 220 },
  3: { mean: 1180, sd: 240 },
  4: { mean: 1550, sd: 220 },
  5: { mean: 1850, sd: 200 },
  6: { mean: 2150, sd: 200 },
  7: { mean: 2400, sd: 180 },
  8: { mean: 2600, sd: 160 },
  9: { mean: 2800, sd: 140 },
};

// ── Helpers ──────────────────────────────────────────────────────

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function computeStreak(activity: Record<string, number>): number {
  const today = new Date();
  const todayDone = (activity[dateKey(today)] ?? 0) > 0;
  // If today hasn't happened yet, still count from yesterday — streak isn't
  // broken until a full day passes without activity.
  let streak = 0;
  const start = todayDone ? 0 : 1;
  for (let i = start; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if ((activity[dateKey(d)] ?? 0) > 0) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

function activeDaysInWindow(activity: Record<string, number>, days: number): number {
  const today = new Date();
  let n = 0;
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if ((activity[dateKey(d)] ?? 0) > 0) n++;
  }
  return n;
}

// Standard normal CDF approximation (Abramowitz & Stegun)
function normalCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const p =
    d *
    t *
    (0.3193815 +
      t *
        (-0.3565638 +
          t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x >= 0 ? 1 - p : p;
}

// ── Public API ───────────────────────────────────────────────────

export function computeScoreFrom(p: Progress, level: HSKCourseLevel): ScoreBreakdown {
  // Vocab: words rated "good" with at least 2 successful reps. Cap at 1500
  // (rough proxy for HSK 9 / near-native active vocab).
  const vocabRaw = Object.values(p.words).filter(
    (w) => w.rating === "good" && w.reps >= 2,
  ).length;
  const vocab = Math.min(1500, vocabRaw);

  // Accuracy: average of the last 20 quiz scores (0–100 each)
  const recentQuizzes = Object.values(p.quizzes)
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 20);
  const accAvg =
    recentQuizzes.length === 0
      ? 0
      : recentQuizzes.reduce((s, q) => s + q.score, 0) / recentQuizzes.length / 100;
  const accuracy = Math.round(accAvg * 400);

  // Streak: min(streak_days, 200)
  const streakDays = computeStreak(p.activity ?? {});
  const streak = Math.min(200, streakDays);

  // Level: 100 per HSK level unlocked (max 900 at HSK 9)
  const levelPts = Math.min(900, level * 100);

  // Consistency: days active in last 30 (max 200 — 30 days = capped 200)
  const consistency = Math.min(200, activeDaysInWindow(p.activity ?? {}, 30) * 7);

  const total = vocab + accuracy + streak + levelPts + consistency;
  return { vocab, accuracy, streak, level: levelPts, consistency, total };
}

export function currentScore(): ScoreBreakdown & {
  level: HSKCourseLevel;
  cohortMean: number;
  percentile: number;
  streakDays: number;
} {
  const p = read();
  const unlocked = readPlacement().unlocked;
  const b = computeScoreFrom(p, unlocked);
  const c = COHORT[unlocked];
  const z = (b.total - c.mean) / c.sd;
  const percentile = Math.round(normalCdf(z) * 100);
  return {
    ...b,
    level: unlocked,
    cohortMean: c.mean,
    percentile,
    streakDays: computeStreak(p.activity ?? {}),
  };
}

// ── Snapshots — for trend arrow ("+47 this week") ────────────────

type Snapshot = { date: string; total: number };

export function snapshotToday(total: number): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_KEY);
    const arr: Snapshot[] = raw ? JSON.parse(raw) : [];
    const today = dateKey(new Date());
    const i = arr.findIndex((s) => s.date === today);
    if (i >= 0) arr[i] = { date: today, total };
    else arr.push({ date: today, total });
    // Keep last 60 days
    const trimmed = arr.slice(-60);
    window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(trimmed));
  } catch {}
}

export function readSnapshots(): Snapshot[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(SNAPSHOT_KEY) || "[]");
  } catch {
    return [];
  }
}

export function weekDelta(currentTotal: number): number {
  const snaps = readSnapshots();
  if (snaps.length === 0) return 0;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  const cutoffKey = dateKey(cutoff);
  // Find oldest snapshot ≥ 7 days ago
  const prior = snaps.filter((s) => s.date <= cutoffKey).pop();
  if (!prior) {
    // No snapshot 7d+ ago — use the oldest one we have as baseline
    return currentTotal - snaps[0].total;
  }
  return currentTotal - prior.total;
}
