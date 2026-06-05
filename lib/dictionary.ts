// In-app dictionary lookup. Searches the whole curriculum for a hanzi or
// hanzi sequence and returns the best match. Used by HanziPopover to give
// instant meanings when users tap any character anywhere in the app.
//
// Why not pull from CC-CEDICT or a remote API? The curriculum is already
// loaded, lookups are O(1) via a precomputed index, and we keep meanings
// consistent with what the lessons teach.

import { grades, type Word } from "@/lib/curriculum";
import { hskCourses } from "@/lib/hsk-courses";

export type DictEntry = {
  hanzi: string;
  pinyin: string;
  english: string;
  /** "exact" = found as a stand-alone curriculum word.
   *  "contains" = found inside a longer word (e.g. tapped 你, matched in 你好) */
  matchKind: "exact" | "contains";
  /** The word the entry was sourced from (useful for showing the host context). */
  source?: { hanzi: string; pinyin: string; english: string };
};

// ─── Index build (lazy, once per page load) ──────────────────────────────

let exactIndex: Map<string, Word> | null = null;
let containsIndex: Map<string, Word> | null = null;

function buildIndex(): void {
  if (exactIndex && containsIndex) return;
  exactIndex = new Map();
  containsIndex = new Map();

  const seen = new Set<string>();
  const allWords: Word[] = [];

  // Theme-based curriculum (HSK 1–4)
  for (const g of grades) {
    for (const l of g.lessons) {
      for (const w of l.words) {
        if (seen.has(w.hanzi)) continue;
        seen.add(w.hanzi);
        allWords.push(w);
      }
    }
  }

  // Auto-generated courses (HSK 5–9)
  for (const course of hskCourses) {
    for (const u of course.units) {
      for (const { lesson } of u.lessons) {
        for (const w of lesson.words) {
          if (seen.has(w.hanzi)) continue;
          seen.add(w.hanzi);
          allWords.push(w);
        }
      }
    }
  }

  // Exact: by full word
  for (const w of allWords) {
    exactIndex.set(w.hanzi, w);
  }

  // Contains: each character of a multi-char word maps to that word IF
  // the character isn't itself a stand-alone entry. (Tapping a character
  // that has its own entry should prefer the exact match.)
  for (const w of allWords) {
    if (w.hanzi.length === 1) continue;
    for (const ch of w.hanzi) {
      if (exactIndex.has(ch)) continue;
      if (!containsIndex.has(ch)) containsIndex.set(ch, w);
    }
  }
}

// ─── Public API ───────────────────────────────────────────────────────────

/**
 * Look up a single character or short sequence. Returns the best match or
 * null if the curriculum doesn't know it.
 */
export function lookup(text: string): DictEntry | null {
  if (!text) return null;
  buildIndex();

  const trimmed = text.trim();
  if (!trimmed) return null;

  // Multi-character or single — try exact whole-word first
  const exact = exactIndex!.get(trimmed);
  if (exact) {
    return {
      hanzi: exact.hanzi,
      pinyin: exact.pinyin,
      english: exact.english,
      matchKind: "exact",
    };
  }

  // Single-character fallback: any word that contains this char
  if (trimmed.length === 1) {
    const containing = containsIndex!.get(trimmed);
    if (containing) {
      return {
        hanzi: trimmed,
        // The pinyin/english here belong to the *containing word*; we still
        // surface them as "best context we have" with matchKind="contains".
        pinyin: containing.pinyin,
        english: containing.english,
        matchKind: "contains",
        source: {
          hanzi: containing.hanzi,
          pinyin: containing.pinyin,
          english: containing.english,
        },
      };
    }
  }

  return null;
}

/**
 * True if the character is a CJK ideograph (worth offering a tap for).
 * Punctuation, latin letters, pinyin, digits → false.
 */
export function isHanzi(ch: string): boolean {
  if (!ch || ch.length === 0) return false;
  const code = ch.codePointAt(0)!;
  // CJK Unified Ideographs (basic + extensions A through C, common range)
  return (
    (code >= 0x4e00 && code <= 0x9fff) || // CJK Unified
    (code >= 0x3400 && code <= 0x4dbf) || // Extension A
    (code >= 0x20000 && code <= 0x2a6df)  // Extension B
  );
}
