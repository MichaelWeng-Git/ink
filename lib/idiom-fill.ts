// 成语填空 · Idiom Fill-in
//
// A puzzle is a 4-character (or other short) idiom/proverb with ONE character
// blanked. Player picks the missing char from 4 options. The 3 decoys are
// drawn from other characters that look or sound similar to keep it hard.
//
// Pool comes from lib/daily-gift.ts — only the items short enough to make a
// good fill puzzle (≤ 6 chars in the hanzi).

import { GIFTS, type Gift } from "@/lib/daily-gift";

export type Puzzle = {
  source: Gift;                  // the original idiom
  display: string[];             // characters, with the blanked one replaced by ""
  blankIndex: number;            // which index is blanked
  answer: string;                // the missing character
  options: string[];             // 4 candidates including the answer
  correctIdx: number;            // index of the answer in `options`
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

// Strip non-hanzi (punctuation, spaces, alpha) from a string.
function hanziOnly(s: string): string[] {
  const out: string[] = [];
  for (const ch of s) {
    if (/[一-鿿]/.test(ch)) out.push(ch);
  }
  return out;
}

// Build the pool of usable gifts (short ones with clean hanzi).
function eligibleGifts(): { gift: Gift; chars: string[] }[] {
  const out: { gift: Gift; chars: string[] }[] = [];
  for (const g of GIFTS) {
    const chars = hanziOnly(g.hanzi);
    if (chars.length < 4 || chars.length > 7) continue;
    out.push({ gift: g, chars });
  }
  return out;
}

// All characters across all gifts — used as the decoy pool.
function allDecoyChars(): string[] {
  const set = new Set<string>();
  for (const g of GIFTS) {
    for (const ch of hanziOnly(g.hanzi)) set.add(ch);
  }
  return Array.from(set);
}

export function nextSeed(): number {
  return (Math.random() * 0x7fffffff) | 0;
}

export function generatePuzzle(seed: number): Puzzle | null {
  const pool = eligibleGifts();
  if (pool.length === 0) return null;
  const rng = mulberry32(seed);

  const { gift, chars } = pool[Math.floor(rng() * pool.length)];
  const blankIndex = Math.floor(rng() * chars.length);
  const answer = chars[blankIndex];

  // Display: same as chars, but the answer position blanked.
  const display = chars.slice();
  display[blankIndex] = "";

  // Decoys: 3 different characters drawn from the universe of all idiom chars,
  // excluding the answer and any char already in this idiom (so the puzzle
  // can't be solved by elimination from the visible chars).
  const visible = new Set(chars);
  const decoyPool = allDecoyChars().filter((c) => !visible.has(c));
  const decoys = shuffle(decoyPool, rng).slice(0, 3);

  const allOptions = shuffle([answer, ...decoys], rng);
  const correctIdx = allOptions.findIndex((c) => c === answer);

  return {
    source: gift,
    display,
    blankIndex,
    answer,
    options: allOptions,
    correctIdx,
  };
}
