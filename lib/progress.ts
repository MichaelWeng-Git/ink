"use client";

// Lightweight, optional progress tracking. All in localStorage.
// Stores per-word ratings + SM-2 SRS state; surfaces "continue" + due review queue.

const KEY = "mandarin.progress.v1";

export type Rating = "again" | "good";

const DAY = 86400 * 1000;

// SM-2 inspired card state
export type WordState = {
  rating: Rating; // last rating
  ts: number; // last reviewed
  reps: number; // streak of consecutive "good" ratings
  ease: number; // ease factor (SM-2), starts 2.5
  interval: number; // days until next review
  due: number; // timestamp when due
};

export type LessonState = {
  index: number;
  total: number;
  ts: number;
};

export type QuizState = {
  passed: boolean;
  score: number; // 0..1
  ts: number;
};

// 错题本 — every word the user has missed at least once, until graduated.
// Graduates after RECOVERY_TARGET consecutive correct recoveries in mistake review.
export type MistakeEntry = {
  misses: number; // total miss count
  recoveries: number; // consecutive "good" recoveries since last miss
  lastMiss: number; // timestamp of most recent miss
};

export const RECOVERY_TARGET = 2;

export type Progress = {
  words: Record<string, WordState>;
  lessons: Record<string, LessonState>;
  quizzes: Record<string, QuizState>;
  mistakes: Record<string, MistakeEntry>;
  last?: { grade: number; lesson: string };
  // Activity dates (YYYY-MM-DD) → cards reviewed that day. Used by the paper calendar.
  activity: Record<string, number>;
};

const empty: Progress = {
  words: {},
  lessons: {},
  quizzes: {},
  mistakes: {},
  activity: {},
};

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function bumpActivity(p: Progress) {
  const k = todayKey();
  p.activity = p.activity ?? {};
  p.activity[k] = (p.activity[k] ?? 0) + 1;
}

export function read(): Progress {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

export function write(p: Progress) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
    // Fire both names — historical: "mandarin:progress" (early Ink was
    // called Mandarin). New canonical: "ink:progress". Several components
    // listen for one or the other; emit both until they all migrate.
    window.dispatchEvent(new Event("mandarin:progress"));
    window.dispatchEvent(new Event("ink:progress"));
  } catch {}
}

// SM-2 step. Quality: 1 = again, 4 = good.
function stepSm2(prev: WordState | undefined, rating: Rating): WordState {
  const now = Date.now();
  const quality = rating === "good" ? 4 : 1;

  const ease = prev?.ease ?? 2.5;
  let newEase = ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (newEase < 1.3) newEase = 1.3;

  let reps: number;
  let interval: number;
  if (quality < 3) {
    reps = 0;
    interval = 0; // re-review now (within session) and again tomorrow
  } else {
    reps = (prev?.reps ?? 0) + 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.round((prev?.interval ?? 1) * newEase);
  }

  return {
    rating,
    ts: now,
    reps,
    ease: newEase,
    interval,
    due: now + interval * DAY,
  };
}

export function rateWord(hanzi: string, rating: Rating) {
  const p = read();
  p.words[hanzi] = stepSm2(p.words[hanzi], rating);
  p.mistakes = p.mistakes ?? {};
  if (rating === "again") {
    const prev = p.mistakes[hanzi];
    p.mistakes[hanzi] = {
      misses: (prev?.misses ?? 0) + 1,
      recoveries: 0,
      lastMiss: Date.now(),
    };
  } else if (p.mistakes[hanzi]) {
    const m = p.mistakes[hanzi];
    const recoveries = m.recoveries + 1;
    if (recoveries >= RECOVERY_TARGET) {
      delete p.mistakes[hanzi];
    } else {
      p.mistakes[hanzi] = { ...m, recoveries };
    }
  }
  bumpActivity(p);
  write(p);
}

// 错题本 helpers
export function logMistake(hanzi: string) {
  const p = read();
  p.mistakes = p.mistakes ?? {};
  const prev = p.mistakes[hanzi];
  p.mistakes[hanzi] = {
    misses: (prev?.misses ?? 0) + 1,
    recoveries: 0,
    lastMiss: Date.now(),
  };
  write(p);
}

export function mistakeList(): Array<{ hanzi: string } & MistakeEntry> {
  const p = read();
  const m = p.mistakes ?? {};
  return Object.entries(m)
    .map(([hanzi, e]) => ({ hanzi, ...e }))
    .sort((a, b) => b.lastMiss - a.lastMiss);
}

export function mistakeCount(): number {
  return Object.keys(read().mistakes ?? {}).length;
}

export function getActivity(): Record<string, number> {
  return read().activity ?? {};
}

export function setLessonProgress(
  grade: number,
  lesson: string,
  index: number,
  total: number,
) {
  const p = read();
  p.lessons[`${grade}/${lesson}`] = {
    index,
    total,
    ts: Date.now(),
  };
  p.last = { grade, lesson };
  write(p);
}

export function getLessonProgress(grade: number, lesson: string) {
  return read().lessons[`${grade}/${lesson}`];
}

export function setQuizResult(key: string, score: number, passed: boolean) {
  const p = read();
  p.quizzes[key] = { passed, score, ts: Date.now() };
  write(p);
}

export function getQuizResult(key: string): QuizState | undefined {
  return read().quizzes[key];
}

export function getLast() {
  return read().last;
}

export function knownCount(): number {
  const p = read();
  return Object.values(p.words).filter(
    (w) => w.rating === "good" && w.reps >= 1,
  ).length;
}

// Words due now or earlier
export function dueWords(seenHanzi?: string[]): string[] {
  const p = read();
  const now = Date.now();
  const candidates = seenHanzi ?? Object.keys(p.words);
  return candidates.filter((h) => {
    const w = p.words[h];
    if (!w) return false;
    return w.due <= now;
  });
}

// A lesson is "complete" if ≥ 80% of its words have been rated "good"
// AND a quiz has been passed for the lesson.
const COMPLETION_THRESHOLD = 0.8;

export function lessonMastery(
  words: { hanzi: string }[],
  quizKey?: string,
): {
  good: number;
  total: number;
  ratio: number;
  cardsDone: boolean;
  quizPassed: boolean;
  complete: boolean;
} {
  const p = read();
  const total = words.length;
  const good = words.filter((w) => p.words[w.hanzi]?.rating === "good").length;
  const ratio = total === 0 ? 0 : good / total;
  const cardsDone = ratio >= COMPLETION_THRESHOLD;
  const quizPassed = quizKey ? !!p.quizzes[quizKey]?.passed : true;
  return {
    good,
    total,
    ratio,
    cardsDone,
    quizPassed,
    complete: cardsDone && quizPassed,
  };
}

// Hook
import { useEffect, useState } from "react";

export function useProgress<T>(selector: (p: Progress) => T): T {
  const [val, setVal] = useState(() => selector(empty));
  useEffect(() => {
    const update = () => setVal(selector(read()));
    update();
    window.addEventListener("mandarin:progress", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("mandarin:progress", update);
      window.removeEventListener("storage", update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return val;
}
