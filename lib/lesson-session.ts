import type { HSKLevel, Word } from "@/lib/curriculum";
import { grades } from "@/lib/curriculum";

export type Exercise =
  | { kind: "meaning"; word: Word; choices: string[]; choiceWords: Word[]; answerIdx: number }
  | { kind: "pinyin"; word: Word; choices: string[]; choiceWords: Word[]; answerIdx: number }
  | { kind: "hanzi"; word: Word; choices: string[]; choiceWords: Word[]; answerIdx: number }
  // Tracing exercise — user draws strokes on a canvas. Backed by
  // hanzi-writer's quiz mode. `targetChar` is the SINGLE character
  // being traced (for multi-char words we trace one char at a time, so
  // exercises stay bite-sized and the canvas can be a real size).
  // Completion is reported by hanzi-writer with a mistake count; the
  // exercise component dispatches success/failure to the lesson shell.
  | { kind: "trace"; word: Word; targetChar: string };

export const TARGET_LENGTH = 12;

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function uniqueBy<T>(arr: T[], key: (x: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const x of arr) {
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  return out;
}

function curriculumWords(): Word[] {
  const all: Word[] = [];
  for (const g of grades) for (const l of g.lessons) all.push(...l.words);
  return uniqueBy(all, (w) => w.hanzi);
}

/**
 * Build a distractor pool whose difficulty matches the lesson's HSK level.
 * - First: words at the same HSK level
 * - If too small: borrow from adjacent HSK levels
 * - The lesson's own words are always included
 * Words without an HSK level only enter the pool when borrowing is needed.
 */
function buildDistractorPool(lessonWords: Word[]): Word[] {
  const lessonLevels = new Set<HSKLevel>();
  for (const w of lessonWords) if (w.hsk) lessonLevels.add(w.hsk);

  const all = curriculumWords();
  const sameLevel = all.filter((w) => w.hsk && lessonLevels.has(w.hsk));

  let pool = uniqueBy([...lessonWords, ...sameLevel], (w) => w.hanzi);

  // Expand to adjacent levels if we need more variety for distractors.
  const NEED = 20;
  if (pool.length < NEED) {
    const adjacent = new Set<HSKLevel>();
    for (const lv of lessonLevels) {
      if (lv > 1) adjacent.add((lv - 1) as HSKLevel);
      if (lv < 6) adjacent.add((lv + 1) as HSKLevel);
    }
    const adjacentWords = all.filter((w) => w.hsk && adjacent.has(w.hsk));
    pool = uniqueBy([...pool, ...adjacentWords], (w) => w.hanzi);
  }

  // Last-resort: if still too thin (rare), fall back to the full curriculum.
  if (pool.length < NEED) {
    pool = uniqueBy([...pool, ...all], (w) => w.hanzi);
  }

  return pool;
}

function pickDistractors(
  word: Word,
  pool: Word[],
  field: "english" | "pinyin" | "hanzi",
  n: number,
): Word[] {
  const candidates = pool.filter((w) => w[field] !== word[field]);
  return shuffle(candidates).slice(0, n);
}

function makeExercise(
  word: Word,
  kind: Exercise["kind"],
  pool: Word[],
): Exercise {
  if (kind === "meaning") {
    const distractors = pickDistractors(word, pool, "english", 3);
    const all = shuffle([word, ...distractors]);
    return {
      kind: "meaning",
      word,
      choices: all.map((w) => w.english),
      choiceWords: all,
      answerIdx: all.findIndex((w) => w.hanzi === word.hanzi),
    };
  }
  if (kind === "pinyin") {
    const distractors = pickDistractors(word, pool, "pinyin", 3);
    const all = shuffle([word, ...distractors]);
    return {
      kind: "pinyin",
      word,
      choices: all.map((w) => w.pinyin),
      choiceWords: all,
      answerIdx: all.findIndex((w) => w.hanzi === word.hanzi),
    };
  }
  const distractors = pickDistractors(word, pool, "hanzi", 3);
  const all = shuffle([word, ...distractors]);
  return {
    kind: "hanzi",
    word,
    choices: all.map((w) => w.hanzi),
    choiceWords: all,
    answerIdx: all.findIndex((w) => w.hanzi === word.hanzi),
  };
}

/**
 * Build a Duolingo-style sequence of ~12 exercises drawn from this lesson's
 * words. Distractors are drawn from the same HSK level as the lesson.
 *
 * Rhythm: 2 intro MCQs → mixed batch → 2 trace exercises at the end.
 * Tracing is the most demanding (active output), so it lives at the back
 * where the user has already seen each character at least twice and
 * has a fighting chance of recall.
 */
export function buildLessonSession(lessonWords: Word[]): Exercise[] {
  if (lessonWords.length === 0) return [];
  const distractorPool = buildDistractorPool(lessonWords);

  // First pass: one "meaning" exercise per word (introduction).
  const intro: Exercise[] = lessonWords.map((w) =>
    makeExercise(w, "meaning", distractorPool),
  );

  // Pick the trace candidates first so we can subtract them from the
  // tail budget. Trace = the FIRST CHAR of up to 2 lesson words. Single-
  // char words preferred; otherwise fall back to multi-char and trace
  // only the leading character. Limit to 2 so a lesson never feels like
  // a writing drill — variety beats depth at this stage.
  const TRACE_BUDGET = 2;
  const traceWords = pickTraceWords(lessonWords, TRACE_BUDGET);
  const traces: Exercise[] = traceWords.map((w) => ({
    kind: "trace" as const,
    word: w,
    targetChar: w.hanzi[0],
  }));

  // Second pass: mixed MCQ kinds, cycling through words. Budget excludes
  // intro + trace slots so the total still lands at TARGET_LENGTH.
  const mixedBudget = TARGET_LENGTH - intro.length - traces.length;
  const kinds: Exercise["kind"][] = ["pinyin", "hanzi", "meaning"];
  const mixed: Exercise[] = [];
  let wi = 0;
  let ki = 0;
  while (mixed.length < Math.max(0, mixedBudget)) {
    const w = lessonWords[wi % lessonWords.length];
    const k = kinds[ki % kinds.length];
    mixed.push(makeExercise(w, k, distractorPool));
    wi++;
    ki++;
  }

  // Keep the first 2 intros up front; shuffle the rest; trace exercises
  // anchor the end so they're the climax, not buried mid-stream.
  const head = intro.slice(0, 2);
  const body = shuffle([...intro.slice(2), ...mixed]);
  return [...head, ...body, ...traces].slice(0, TARGET_LENGTH);
}

/** Pick the best lesson words to trace. Prefers single-character words
 *  (cleaner exercise — one canvas = one char). Falls back to multi-char
 *  words, tracing just the first character. */
function pickTraceWords(lessonWords: Word[], n: number): Word[] {
  if (n <= 0) return [];
  const singles = lessonWords.filter((w) => w.hanzi.length === 1);
  const multis = lessonWords.filter((w) => w.hanzi.length > 1);
  const pool = [...singles, ...multis]; // singles first
  // De-dupe by first character — no point tracing the same char twice
  // in one lesson (e.g. "你好" and "你们" would both queue "你").
  const seen = new Set<string>();
  const out: Word[] = [];
  for (const w of pool) {
    const c = w.hanzi[0];
    if (seen.has(c)) continue;
    seen.add(c);
    out.push(w);
    if (out.length >= n) break;
  }
  return out;
}
