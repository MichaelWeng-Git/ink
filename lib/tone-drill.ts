"use client";

// 60-second tone discrimination drill.
// Picks a random syllable + random tone, plays it, asks the user to identify the tone.

const SYLLABLES = [
  "ma", "ba", "da", "ta", "na", "la", "ka", "ha",
  "fan", "lan", "shan", "zhan", "chan", "ran",
  "men", "ren", "fen", "shen",
  "ming", "ting", "qing", "xing",
  "hao", "lao", "dao", "shao", "zhao",
  "yi", "wu", "yu", "ye", "wo",
  "shi", "ji", "qi", "xi", "li", "ni", "bi", "mi",
  "gu", "ku", "hu", "tu", "du",
  "ren", "men", "shen", "chen",
  "you", "kou", "shou", "zou", "tou",
];

const TONE_VOWELS: Record<string, [string, string, string, string]> = {
  // For displaying the right answer with the correct tone mark
  // Maps base vowel → [1, 2, 3, 4] tone marks
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

// Find the priority vowel to put the tone mark on (a > o > e > most others)
function priorityVowelIndex(syl: string): number {
  const order = ["a", "o", "e", "i", "u", "ü"];
  for (const v of order) {
    const i = syl.indexOf(v);
    if (i !== -1) return i;
  }
  return -1;
}

export function withToneMark(syl: string, tone: 1 | 2 | 3 | 4): string {
  const i = priorityVowelIndex(syl);
  if (i === -1) return syl;
  const v = syl[i];
  const marks = TONE_VOWELS[v];
  if (!marks) return syl;
  return syl.slice(0, i) + marks[tone - 1] + syl.slice(i + 1);
}

export type Tone = 1 | 2 | 3 | 4;

export type DrillItem = {
  syllable: string;
  tone: Tone;
  display: string; // e.g. "mā"
  audioText: string; // what to send to TTS
};

export function nextItem(): DrillItem {
  const syllable = SYLLABLES[Math.floor(Math.random() * SYLLABLES.length)];
  const tone = (1 + Math.floor(Math.random() * 4)) as Tone;
  return {
    syllable,
    tone,
    display: withToneMark(syllable, tone),
    audioText: `${syllable}${tone}`,
  };
}

// ---------------- Stats persistence ----------------

const KEY = "ink.tone-drill.v1";
const ROLLING = 50; // last N attempts for rolling accuracy

type Attempt = { ts: number; correct: boolean };
type DrillStats = { attempts: Attempt[]; total: number; correct: number };

const empty: DrillStats = { attempts: [], total: 0, correct: 0 };

export function readStats(): DrillStats {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

export function recordAttempt(correct: boolean) {
  if (typeof window === "undefined") return;
  const s = readStats();
  s.attempts = [...s.attempts, { ts: Date.now(), correct }].slice(-ROLLING);
  s.total += 1;
  if (correct) s.correct += 1;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

export type ToneSnapshot = {
  total: number;
  correct: number;
  rollingAcc: number; // 0..1, of last ROLLING
  rollingN: number;
};

export function snapshot(): ToneSnapshot {
  const s = readStats();
  const rollingN = s.attempts.length;
  const rollingCorrect = s.attempts.filter((a) => a.correct).length;
  return {
    total: s.total,
    correct: s.correct,
    rollingAcc: rollingN === 0 ? 0 : rollingCorrect / rollingN,
    rollingN,
  };
}
