// 词龙 · Word Dragon
//
// A round: given the last character of the previous word, pick the next word
// from 4 candidates. Exactly ONE candidate starts with the required character.
// The other 3 are decoys (real words at your HSK level that start with
// different characters). Wrong pick = chain broken.
//
// Deterministic by (seed, hsk, prevHanzi) so same state → same round (useful
// for testing), but seed is bumped each round so games never feel scripted.

import { allWords } from "@/lib/all-words";
import type { Word, HSKLevel } from "@/lib/curriculum";

export type Round = {
  link: string;           // the char the next word must start with
  options: Word[];        // 4 candidates, exactly 1 chains correctly
  correctIdx: number;     // index of the correct option in `options`
};

function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Pool of words at or below the user's HSK level. We cache by max-hsk so we
// don't rebuild on every round.
const poolCache = new Map<number, Word[]>();
function poolForHsk(maxHsk: number): Word[] {
  if (poolCache.has(maxHsk)) return poolCache.get(maxHsk)!;
  const list: Word[] = [];
  for (const w of allWords().values()) {
    const lvl = w.hsk ?? 1;
    if (lvl <= maxHsk) list.push(w);
  }
  poolCache.set(maxHsk, list);
  return list;
}

/** Pick a random seed word — used at game start. */
export function pickSeedWord(maxHsk: number, seed: number): Word | null {
  const pool = poolForHsk(maxHsk);
  if (pool.length === 0) return null;
  const rng = mulberry32(seed);
  return pool[Math.floor(rng() * pool.length)];
}

/**
 * Build a round given the previous word's last character.
 * Returns null when no chaining option exists (dead-end → round of life).
 */
export function buildRound(
  prev: Word,
  maxHsk: number,
  seed: number,
): Round | null {
  const link = prev.hanzi[prev.hanzi.length - 1];
  const pool = poolForHsk(maxHsk);
  const rng = mulberry32(seed);

  const candidates = pool.filter(
    (w) => w.hanzi.startsWith(link) && w.hanzi !== prev.hanzi,
  );
  if (candidates.length === 0) return null;
  const correct = candidates[Math.floor(rng() * candidates.length)];

  // Decoys: 3 real words that DON'T start with `link`, and aren't `correct`.
  const decoyPool = pool.filter(
    (w) => !w.hanzi.startsWith(link) && w.hanzi !== correct.hanzi,
  );
  const decoys = shuffle(decoyPool, rng).slice(0, 3);

  const allOptions = shuffle([correct, ...decoys], rng);
  const correctIdx = allOptions.findIndex((w) => w.hanzi === correct.hanzi);

  return { link, options: allOptions, correctIdx };
}

export function nextSeed(): number {
  return (Math.random() * 0x7fffffff) | 0;
}

export type HSK = HSKLevel;
