// Deterministically pick a "character of the day" from the curated set that
// has good etymology data. Same character all day, different next day.

import { ETYMOLOGY, type Etymology } from "@/lib/etymology";
import { findWord } from "@/lib/all-words";

export type DailyCharacter = {
  hanzi: string;
  pinyin: string | null;
  english: string | null;
  etymology: Etymology;
};

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function pickCharacterForDay(day: string): DailyCharacter {
  const keys = Object.keys(ETYMOLOGY);
  const hanzi = keys[hash(day) % keys.length];
  const word = findWord(hanzi);
  return {
    hanzi,
    pinyin: word?.pinyin ?? null,
    english: word?.english ?? null,
    etymology: ETYMOLOGY[hanzi],
  };
}
