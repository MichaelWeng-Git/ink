// Deterministic daily picks. Same day → same recommendations across visits.

import { grades, type Grade, type Lesson, type Word } from "@/lib/curriculum";
import { readers, type Reader } from "@/lib/readers";
import { scenarios, type Scenario } from "@/lib/scenarios";
import { decks } from "@/lib/hsk-decks";

// FNV-1a hash → unsigned 32-bit
function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function pickFromArray<T>(arr: T[], salt: string): T {
  if (arr.length === 0) throw new Error("empty");
  const h = hash(`${todayKey()}:${salt}`);
  return arr[h % arr.length];
}

export function todaysReader(): Reader {
  return pickFromArray(readers, "reader");
}

export function todaysScenario(): Scenario {
  return pickFromArray(scenarios, "scenario");
}

export function todaysWord(): Word {
  // Prefer HSK 1 deck for "word of the day" — easy enough for everyone.
  const pool = decks.find((d) => d.hsk === 1)?.words ?? [];
  return pickFromArray(pool, "word");
}

// Find the user's "next lesson" — the first uncomplete + unlocked lesson.
// Without progress info this falls back to grade 1 lesson 1.
export function nextLessonGuess(): { grade: Grade; lesson: Lesson } {
  return { grade: grades[0], lesson: grades[0].lessons[0] };
}

// Local-only helper: given the progress snapshot, find the actual best lesson.
import type { Progress } from "@/lib/progress";
import { lessonMastery } from "@/lib/progress";

export function nextLessonFromProgress(p: Progress): {
  grade: Grade;
  lesson: Lesson;
} {
  for (const g of grades) {
    let prevDone = true;
    for (const l of g.lessons) {
      if (!prevDone) break;
      const m = lessonMastery(l.words, `${g.number}/${l.id}`);
      if (!m.complete) {
        return { grade: g, lesson: l };
      }
      prevDone = m.complete;
    }
  }
  return nextLessonGuess();
}

// What word is "next up" for the user — the first unrated word in the next lesson.
export function nextWordFromProgress(p: Progress): Word | null {
  const { lesson } = nextLessonFromProgress(p);
  for (const w of lesson.words) {
    const state = p.words[w.hanzi];
    if (!state) return w;
  }
  // All seen — return first
  return lesson.words[0] ?? null;
}
