// Tone Sleuth — generate puzzles where Mò Mò speaks a real sentence and the
// user has to spot which character's *displayed pinyin* doesn't match what
// they heard.
//
// We deliberately keep the audio truthful (TTS speaks the correct sentence)
// and corrupt the visible pinyin on one character. This trains the ear and
// the eye to disagree productively.

import { scenarios } from "@/lib/scenarios";
import { detectTone, pickDifferentTone, setTone, type Tone } from "@/lib/pinyin";

export type Char = {
  hanzi: string;
  pinyin: string;     // displayed pinyin (may be corrupted on exactly one char)
  truePinyin: string; // ground truth
  tone: Tone;         // ground-truth tone
  trueTone: Tone;     // alias for tone (kept for clarity in UI)
  corrupted: boolean;
};

export type Puzzle = {
  id: string;          // stable per puzzle: `${scenarioId}-${turnIndex}-${seed}`
  hanzi: string;       // full sentence, no spaces, with punctuation
  chars: Char[];       // one entry per *hanzi* character (punctuation dropped)
  trueSentence: string; // what TTS should speak
  hsk: number;
  source: { scenarioId: string; who: string };
};

// Drop punctuation tokens; flatten word tokens to character-level.
// For a token like ("我们", "wǒ men"), split the pinyin by whitespace and
// align with characters. Tokens whose pinyin doesn't cleanly split are
// skipped (defensive — keeps puzzles solvable).
function flattenTurn(turnTokens: Array<{ kind: string; hanzi?: string; pinyin?: string }>):
  { hanzi: string; pinyin: string }[]
{
  const out: { hanzi: string; pinyin: string }[] = [];
  for (const tok of turnTokens) {
    if (tok.kind !== "word" || !tok.hanzi || !tok.pinyin) continue;
    const syllables = tok.pinyin.trim().split(/\s+/);
    const chars = Array.from(tok.hanzi);
    if (syllables.length !== chars.length) continue;
    for (let i = 0; i < chars.length; i++) {
      out.push({ hanzi: chars[i], pinyin: syllables[i] });
    }
  }
  return out;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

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

// All sentences across scenarios up to the requested HSK level. We keep
// sentences with 3-10 characters — shorter ones are too easy, longer ones
// are noise.
function candidateSentences(maxHsk: number) {
  const out: Array<{
    scenarioId: string;
    who: string;
    chars: { hanzi: string; pinyin: string }[];
    hsk: number;
    fullHanzi: string;
  }> = [];
  for (const s of scenarios) {
    if (s.hsk > maxHsk) continue;
    for (const turn of s.turns) {
      const chars = flattenTurn(turn.tokens);
      if (chars.length < 3 || chars.length > 10) continue;
      const fullHanzi = chars.map((c) => c.hanzi).join("");
      out.push({
        scenarioId: s.id,
        who: turn.who,
        chars,
        hsk: s.hsk,
        fullHanzi,
      });
    }
  }
  return out;
}

// Generate one puzzle. Deterministic given (hsk, seed).
export function generatePuzzle(hsk: number, seed: number): Puzzle | null {
  const pool = candidateSentences(hsk);
  if (pool.length === 0) return null;
  const rng = mulberry32(seed);

  const picked = pool[Math.floor(rng() * pool.length)];
  const targetIdx = Math.floor(rng() * picked.chars.length);

  const chars: Char[] = picked.chars.map((c, i) => {
    const trueTone = detectTone(c.pinyin);
    if (i !== targetIdx) {
      return {
        hanzi: c.hanzi,
        pinyin: c.pinyin,
        truePinyin: c.pinyin,
        tone: trueTone,
        trueTone,
        corrupted: false,
      };
    }
    const newTone = pickDifferentTone(trueTone, rng);
    const corrupted = setTone(c.pinyin, newTone);
    return {
      hanzi: c.hanzi,
      pinyin: corrupted,
      truePinyin: c.pinyin,
      tone: newTone,
      trueTone,
      corrupted: true,
    };
  });

  return {
    id: `${picked.scenarioId}-${picked.who}-${seed}`,
    hanzi: picked.fullHanzi,
    chars,
    trueSentence: picked.fullHanzi,
    hsk: picked.hsk,
    source: { scenarioId: picked.scenarioId, who: picked.who },
  };
}

// Seed convenience — give a value if you want the same puzzle on reload.
export function nextSeed(): number {
  return (Math.random() * 0x7fffffff) | 0;
}

export function seedFromDay(day: string): number {
  return hash(day);
}
