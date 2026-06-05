"use client";

import Link from "next/link";
import { useLensHistory } from "@/lib/lens-history";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { speak } from "@/lib/speak";
import { Volume2 } from "lucide-react";

/**
 * Lens history list — newest first. Each row: hanzi · tone-colored
 * pinyin · english · 🔊. Empty state nudges the user to /lens.
 */
export default function LensHistoryList() {
  const items = useLensHistory();

  if (items.length === 0) {
    return (
      <div>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5">
          You haven&apos;t captured anything yet. Point your camera at
          something and Mò Mò will name it for you.
        </p>
        <Link
          href="/lens"
          className="press inline-flex items-center justify-center h-12 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{
            background: "var(--cinnabar)",
            boxShadow: "0 5px 0 var(--cinnabar-deep)",
          }}
        >
          Open Lens →
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="text-xs text-muted-foreground mb-3 tabular-nums">
        {items.length} {items.length === 1 ? "word" : "words"} captured
      </div>
      <ul className="space-y-2">
        {items.map((e) => (
          <li
            key={e.id}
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
              {e.hanzi}
            </div>
            <div className="min-w-0 flex-1">
              <Toned pinyin={e.pinyin} />
              <div className="text-sm text-muted-foreground truncate">
                {e.en}
              </div>
            </div>
            <button
              type="button"
              onClick={() => speak(e.hanzi)}
              aria-label={`Listen to ${e.hanzi}`}
              className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors shrink-0"
            >
              <Volume2 className="w-4 h-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Toned({ pinyin }: { pinyin: string }) {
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
