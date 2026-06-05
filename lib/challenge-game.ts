// Daily challenge speed-round exercise builder.
//
// One fresh exercise per call. Game component decides when to pull the next.

import type { Word } from "@/lib/curriculum";
import { decks } from "@/lib/hsk-decks";
import { grades } from "@/lib/curriculum";
import type { ChallengeType } from "@/lib/daily-challenge";
import type { HSKCourseLevel } from "@/lib/hsk-courses";

export type ChoiceExercise = {
  kind: "meaning" | "cloze";
  prompt: { hanzi?: string; pinyin?: string; sentence?: string };
  choices: string[];
  answerIdx: number;
  word: Word;
};

export type TypeExercise = {
  kind: "type-pinyin";
  prompt: { hanzi: string; english: string };
  answer: string; // tone-less, lowercase, no spaces
  pretty: string; // toned pinyin, for the "correct" feedback
  word: Word;
};

export type GameExercise = ChoiceExercise | TypeExercise;

// ── helpers ───────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const TONE_STRIP: Record<string, string> = {
  ā: "a", á: "a", ǎ: "a", à: "a",
  ē: "e", é: "e", ě: "e", è: "e",
  ī: "i", í: "i", ǐ: "i", ì: "i",
  ō: "o", ó: "o", ǒ: "o", ò: "o",
  ū: "u", ú: "u", ǔ: "u", ù: "u",
  ǖ: "u", ǘ: "u", ǚ: "u", ǜ: "u",
  ü: "u",
};

export function normalizePinyin(s: string): string {
  let out = "";
  for (const ch of s) out += TONE_STRIP[ch] ?? ch;
  return out.toLowerCase().replace(/[^a-z]/g, "");
}

function poolForLevel(level: HSKCourseLevel): Word[] {
  return decks.find((d) => d.hsk === level)?.words ?? decks[0].words;
}

function curriculumPool(level: HSKCourseLevel): Word[] {
  const out: Word[] = [];
  for (const g of grades) {
    for (const l of g.lessons) {
      if (l.hsk !== level) continue;
      for (const w of l.words) if (w.example) out.push(w);
    }
  }
  return out;
}

// ── builders ──────────────────────────────────────────────────────

function buildMeaning(level: HSKCourseLevel): ChoiceExercise {
  const pool = poolForLevel(level);
  const word = pool[Math.floor(Math.random() * pool.length)];
  const distractors = shuffle(pool.filter((w) => w.english !== word.english)).slice(0, 3);
  const choices = shuffle([word, ...distractors]).map((w) => w.english);
  return {
    kind: "meaning",
    prompt: { hanzi: word.hanzi, pinyin: word.pinyin },
    choices,
    answerIdx: choices.indexOf(word.english),
    word,
  };
}

function buildCloze(level: HSKCourseLevel): ChoiceExercise | null {
  const pool = curriculumPool(level);
  if (pool.length === 0) return null;
  const word = pool[Math.floor(Math.random() * pool.length)];
  if (!word.example) return null;
  // Replace the target hanzi in the example with a blank.
  const blanked = word.example.hanzi.includes(word.hanzi)
    ? word.example.hanzi.replace(word.hanzi, "＿＿")
    : word.example.hanzi + " ＿＿";

  const others = shuffle(pool.filter((w) => w.hanzi !== word.hanzi)).slice(0, 3);
  const choices = shuffle([word, ...others]).map((w) => w.hanzi);
  return {
    kind: "cloze",
    prompt: { sentence: blanked },
    choices,
    answerIdx: choices.indexOf(word.hanzi),
    word,
  };
}

function buildTypePinyin(level: HSKCourseLevel): TypeExercise {
  const pool = poolForLevel(level);
  // Prefer 1-3 syllable words so typing isn't a marathon.
  const candidates = pool.filter((w) => w.hanzi.length <= 3);
  const word = (candidates.length ? candidates : pool)[
    Math.floor(Math.random() * (candidates.length || pool.length))
  ];
  return {
    kind: "type-pinyin",
    prompt: { hanzi: word.hanzi, english: word.english },
    answer: normalizePinyin(word.pinyin),
    pretty: word.pinyin,
    word,
  };
}

// ── public API ────────────────────────────────────────────────────

export function nextExercise(
  type: ChallengeType,
  level: HSKCourseLevel,
): GameExercise {
  if (type === "writing") return buildTypePinyin(level);
  if (type === "reading") return buildCloze(level) ?? buildMeaning(level);
  if (type === "mixed") {
    const r = Math.random();
    if (r < 0.34) return buildMeaning(level);
    if (r < 0.67) return buildCloze(level) ?? buildMeaning(level);
    return buildTypePinyin(level);
  }
  // vocab (default)
  return buildMeaning(level);
}

// ── medal / rank from score ───────────────────────────────────────

export function rankFromScore(score: number): 1 | 2 | 3 | 0 {
  if (score >= 90) return 1;
  if (score >= 70) return 2;
  if (score >= 50) return 3;
  return 0;
}

export function medalLabel(rank: 1 | 2 | 3 | 0): string {
  return rank === 1 ? "金牌" : rank === 2 ? "银牌" : rank === 3 ? "铜牌" : "再来一次";
}
