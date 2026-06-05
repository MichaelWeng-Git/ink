"use client";

import { Volume2 } from "lucide-react";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { speak } from "@/lib/speak";

/**
 * Flat vocabulary list for one HSK level. One row per word:
 *   [hanzi]  [tone-colored pinyin]   [english]   [🔊]
 *
 * Identical styling to the Mistake-bank list — same brand pattern,
 * so the user recognizes "this is a vocab row" everywhere.
 */
export default function HSKWords({
  words,
}: {
  words: { hanzi: string; pinyin: string; english: string }[];
}) {
  if (words.length === 0) {
    return (
      <div className="rounded-2xl p-6 text-center text-sm text-muted-foreground" style={{ border: "1px solid var(--border)" }}>
        No words in this level yet.
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {words.map((w) => (
        <li
          key={w.hanzi}
          className="rounded-2xl bg-surface p-3 flex items-center gap-3"
          style={{ border: "1px solid var(--border)" }}
        >
          <div
            className="font-hanzi text-3xl shrink-0 leading-none whitespace-nowrap"
            style={{
              fontWeight: 500,
              color: "var(--foreground)",
              minWidth: 48,
            }}
          >
            {w.hanzi}
          </div>
          <div className="min-w-0 flex-1">
            <TonedPinyin pinyin={w.pinyin} />
            <div className="text-sm text-muted-foreground truncate">
              {w.english}
            </div>
          </div>
          <button
            type="button"
            onClick={() => speak(w.hanzi)}
            aria-label={`Listen to ${w.hanzi}`}
            className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors shrink-0"
          >
            <Volume2 className="w-4 h-4" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <div className="text-lg tracking-wide leading-tight">
      {parts.map((p, i) => (
        <span
          key={i}
          style={{ color: toneColor(p.tone) }}
          className="font-medium"
        >
          {p.syllable}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </div>
  );
}
