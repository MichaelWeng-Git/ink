"use client";

// Build today's 5-minute session as a quiz-style sequence (Duolingo-pace, Ink-style).
//
// Each new word becomes 2 cards: a brief intro, then a quiz.
// Each due review becomes 1 quiz card.
// Total capped at SESSION_MAX cards (~5 min).

import { dueWords, read, rateWord } from "@/lib/progress";
import { allWords } from "@/lib/all-words";
import { nextLessonFromProgress } from "@/lib/today";
import type { Word } from "@/lib/curriculum";

export type ItemKind = "intro" | "pick-meaning" | "listen-pick" | "pick-pinyin";

export type SessionItem = {
  kind: ItemKind;
  word: Word;
  // For quiz items:
  options?: string[];
  answer?: string;
  // Meta
  isReview: boolean;
};

export const SESSION_MAX = 8;
export const SESSION_MAX_NEW = 3;
export const SESSION_MAX_REVIEW = 5;

const QUIZ_KINDS: ItemKind[] = ["pick-meaning", "listen-pick", "pick-pinyin"];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickDistinct<T>(arr: T[], n: number, exclude: T): T[] {
  const pool = arr.filter((x) => x !== exclude);
  return shuffle(pool).slice(0, n);
}

function buildQuiz(word: Word, pool: Word[], isReview: boolean): SessionItem {
  const kind = QUIZ_KINDS[Math.floor(Math.random() * QUIZ_KINDS.length)];
  switch (kind) {
    case "pick-meaning": {
      const distractors = pickDistinct(
        pool.map((w) => w.english),
        3,
        word.english,
      );
      return {
        kind,
        word,
        isReview,
        options: shuffle([word.english, ...distractors]),
        answer: word.english,
      };
    }
    case "listen-pick": {
      const distractors = pickDistinct(
        pool.map((w) => w.hanzi),
        3,
        word.hanzi,
      );
      return {
        kind,
        word,
        isReview,
        options: shuffle([word.hanzi, ...distractors]),
        answer: word.hanzi,
      };
    }
    case "pick-pinyin": {
      const distractors = pickDistinct(
        pool.map((w) => w.pinyin),
        3,
        word.pinyin,
      );
      return {
        kind,
        word,
        isReview,
        options: shuffle([word.pinyin, ...distractors]),
        answer: word.pinyin,
      };
    }
    default:
      // Fallback
      return { kind: "pick-meaning", word, isReview };
  }
}

export function buildSession(): SessionItem[] {
  const p = read();
  const dict = allWords();
  const dictArr = Array.from(dict.values());

  // Pull new words
  const { lesson } = nextLessonFromProgress(p);
  const newWords: Word[] = [];
  for (const w of lesson.words) {
    if (newWords.length >= SESSION_MAX_NEW) break;
    if (p.words[w.hanzi]) continue;
    newWords.push(w);
  }

  // Pull review words
  const due = dueWords();
  const reviewWords: Word[] = [];
  for (const h of due) {
    if (reviewWords.length >= SESSION_MAX_REVIEW) break;
    const w = dict.get(h);
    if (w) reviewWords.push(w);
  }

  // Compose the sequence: intro+quiz pairs for new, single quizzes for review.
  // Interleave so it doesn't feel monotone.
  const items: SessionItem[] = [];

  // Distractor pool — all known words + sample from the curriculum
  const pool: Word[] = [
    ...newWords,
    ...reviewWords,
    ...shuffle(dictArr).slice(0, 30),
  ];

  // Start with a review if there are any (warm-up with familiar)
  if (reviewWords.length > 0) {
    items.push(buildQuiz(reviewWords[0], pool, true));
  }

  // Interleave: intro, quiz of that word, then review, repeat
  let newIdx = 0;
  let reviewIdx = reviewWords.length > 0 ? 1 : 0;

  while (items.length < SESSION_MAX) {
    if (newIdx < newWords.length) {
      const w = newWords[newIdx++];
      items.push({ kind: "intro", word: w, isReview: false });
      if (items.length >= SESSION_MAX) break;
      items.push(buildQuiz(w, pool, false));
    }
    if (items.length >= SESSION_MAX) break;
    if (reviewIdx < reviewWords.length) {
      items.push(buildQuiz(reviewWords[reviewIdx++], pool, true));
    }
    if (newIdx >= newWords.length && reviewIdx >= reviewWords.length) break;
  }

  return items.slice(0, SESSION_MAX);
}

export function sessionMeta() {
  const items = buildSession();
  const reviews = items.filter((i) => i.isReview && i.kind !== "intro").length;
  const newCount = new Set(
    items.filter((i) => !i.isReview).map((i) => i.word.hanzi),
  ).size;
  return { total: items.length, reviewCount: reviews, newCount };
}

// Outcome handler: only quiz items affect SRS. Intro cards are just "shown."
export function recordOutcome(item: SessionItem, correct: boolean) {
  if (item.kind === "intro") return;
  rateWord(item.word.hanzi, correct ? "good" : "again");
}
