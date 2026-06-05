// Unified card type for the duel game, supporting multiple match modes.
// A "card" is one round of play: a prompt + the hidden answer + a hand of
// distractor choices.

import { IDIOMS, drawRound, splitIdiom, type Idiom } from "@/lib/duel-data";
import { decks } from "@/lib/hsk-decks";
import type { Word } from "@/lib/curriculum";

export type GameMode = "idiom" | "word" | "pinyin";

export type ModeMeta = {
  id: GameMode;
  seal: string;       // hanzi for the chip
  zh: string;         // Chinese label
  en: string;         // English label
  blurb: string;      // one-line description
};

export const MODES: ModeMeta[] = [
  { id: "idiom", seal: "成", zh: "成语接龙", en: "Idiom",  blurb: "前两字 → 后两字" },
  { id: "word",  seal: "词", zh: "词组配对", en: "Word",   blurb: "前字 → 后字 (HSK)" },
  { id: "pinyin", seal: "音", zh: "听音辨字", en: "Pinyin", blurb: "汉字 → 拼音" },
];

export function getMode(id: GameMode): ModeMeta {
  return MODES.find((m) => m.id === id) ?? MODES[0];
}

export type DuelCard = {
  mode: GameMode;
  full: string;        // complete word/idiom for the reveal
  prompt: string;      // visible part of the card (the "first half")
  answer: string;      // hidden part (the "second half") — also the correct hand choice
  pinyin: string;      // full reading for reveal
  meaning: string;     // English gloss for reveal
  hand: string[];      // 5 choices, including the answer
  answerIdx: number;
  promptCharCount: number; // for rendering placeholder (？？ vs ？)
  answerCharCount: number;
};

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function uniq<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

// ---------- Idiom mode ----------

function buildIdiomCard(target: Idiom, allIdioms: Idiom[]): DuelCard {
  const { first, last } = splitIdiom(target);
  const distractorPool = uniq(
    allIdioms
      .filter((i) => i.hanzi !== target.hanzi)
      .map((i) => splitIdiom(i).last),
  ).filter((l) => l !== last);
  const distractors = shuffle(distractorPool).slice(0, 3);
  const hand = shuffle([last, ...distractors]);
  return {
    mode: "idiom",
    full: target.hanzi,
    prompt: first,
    answer: last,
    pinyin: target.pinyin,
    meaning: target.meaning,
    hand,
    answerIdx: hand.indexOf(last),
    promptCharCount: 2,
    answerCharCount: 2,
  };
}

function drawIdiomRound(n: number, tierIdx: number): DuelCard[] {
  // Delegate the tier-weighted picking to the data layer so the 5-band
  // distribution stays in one place.
  const chosen = drawRound(n, tierIdx);
  return chosen.map((i) => buildIdiomCard(i, IDIOMS));
}

// ---------- Word mode ----------

// All 2-char HSK words across the four decks.
function twoCharWordPool(): Word[] {
  const out: Word[] = [];
  for (const d of decks) {
    for (const w of d.words) {
      if (w.hanzi.length === 2) out.push(w);
    }
  }
  return out;
}

function pickWordPool(tierIdx: number): Word[] {
  const all = twoCharWordPool();
  // Six-tier HSK banding, gradually climbing. Top tier locks to HSK 4.
  // Each step adds a level and drops the easiest one — smooth ramp.
  switch (tierIdx) {
    case 0: // Bronze
      return all.filter((w) => w.hsk === 1);
    case 1: // Silver
      return all.filter((w) => w.hsk === 1);
    case 2: // Gold
      return all.filter((w) => (w.hsk ?? 0) >= 1 && (w.hsk ?? 0) <= 2);
    case 3: // Jade
      return all.filter((w) => (w.hsk ?? 0) >= 2 && (w.hsk ?? 0) <= 3);
    case 4: // Cinnabar
      return all.filter((w) => (w.hsk ?? 0) >= 3 && (w.hsk ?? 0) <= 4);
    case 5: // Ink
    default:
      return all.filter((w) => (w.hsk ?? 0) >= 3);
  }
}

function buildWordCard(target: Word, pool: Word[]): DuelCard {
  const first = target.hanzi[0];
  const last = target.hanzi[1];
  const distractorPool = uniq(
    pool.filter((w) => w.hanzi !== target.hanzi).map((w) => w.hanzi[1]),
  ).filter((c) => c !== last);
  const distractors = shuffle(distractorPool).slice(0, 3);
  const hand = shuffle([last, ...distractors]);
  return {
    mode: "word",
    full: target.hanzi,
    prompt: first,
    answer: last,
    pinyin: target.pinyin,
    meaning: target.english,
    hand,
    answerIdx: hand.indexOf(last),
    promptCharCount: 1,
    answerCharCount: 1,
  };
}

function drawWordRound(n: number, tierIdx: number): DuelCard[] {
  const pool = pickWordPool(tierIdx);
  const universe = twoCharWordPool(); // for distractors, we want variety
  const picks = shuffle(pool).slice(0, n);
  return picks.map((w) => buildWordCard(w, universe));
}

// ---------- Pinyin mode ----------

function buildPinyinCard(target: Word, pool: Word[]): DuelCard {
  // prompt = full hanzi; answer = correct pinyin string
  const distractorPool = uniq(
    pool.filter((w) => w.pinyin !== target.pinyin).map((w) => w.pinyin),
  );
  const distractors = shuffle(distractorPool).slice(0, 3);
  const hand = shuffle([target.pinyin, ...distractors]);
  return {
    mode: "pinyin",
    full: target.hanzi,
    prompt: target.hanzi,
    answer: target.pinyin,
    pinyin: target.pinyin,
    meaning: target.english,
    hand,
    answerIdx: hand.indexOf(target.pinyin),
    promptCharCount: target.hanzi.length,
    answerCharCount: 0, // pinyin is romanized, not hanzi
  };
}

function drawPinyinRound(n: number, tierIdx: number): DuelCard[] {
  const pool = pickWordPool(tierIdx);
  const picks = shuffle(pool).slice(0, n);
  return picks.map((w) => buildPinyinCard(w, twoCharWordPool()));
}

// ---------- Public API ----------

export function drawCards(mode: GameMode, n: number, tierIdx: number): DuelCard[] {
  switch (mode) {
    case "idiom":
      return drawIdiomRound(n, tierIdx);
    case "word":
      return drawWordRound(n, tierIdx);
    case "pinyin":
      return drawPinyinRound(n, tierIdx);
  }
}
