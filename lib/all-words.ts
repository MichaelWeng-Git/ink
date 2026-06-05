// Aggregate every word in the curriculum (and decks, when added) so we can
// look up details for any due-review entry.

import { grades, type Word } from "@/lib/curriculum";
import { decks } from "@/lib/hsk-decks";

let cache: Map<string, Word> | null = null;

export function allWords(): Map<string, Word> {
  if (cache) return cache;
  const m = new Map<string, Word>();
  for (const g of grades) {
    for (const l of g.lessons) {
      for (const w of l.words) {
        if (!m.has(w.hanzi)) m.set(w.hanzi, w);
      }
    }
  }
  for (const d of decks) {
    for (const w of d.words) {
      if (!m.has(w.hanzi)) m.set(w.hanzi, w);
    }
  }
  cache = m;
  return m;
}

export function findWord(hanzi: string): Word | undefined {
  return allWords().get(hanzi);
}
