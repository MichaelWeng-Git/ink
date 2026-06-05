"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dueWords, rateWord, useProgress } from "@/lib/progress";
import { findWord } from "@/lib/all-words";
import type { Word } from "@/lib/curriculum";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { speak } from "@/lib/speak";
import { Volume2 } from "lucide-react";

/**
 * SRS review session.
 *
 * Rewritten to match the rest of the app. Was using ui/Card + ui/Badge +
 * ui/Button with the cinnabar-era variants (old palette) and an "SRS"
 * badge floating in the corner — user caught it: "Review 还有 Tone
 * Drill 现在的风格和我们整体的风格不一样". Now uses plain rounded
 * surface cards + the brand button system (`bg-foreground`, jade for
 * confirm, cinnabar-deep for "again") — same vocabulary as everything
 * else built recently.
 */

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="text-lg tracking-wide">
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
    </span>
  );
}

export default function ReviewQueue() {
  const due = useProgress(() => dueWords());
  const [queue, setQueue] = useState<Word[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (queue.length === 0 && due.length > 0) {
      const words = due
        .map((h) => findWord(h))
        .filter((w): w is Word => Boolean(w));
      setQueue(words);
      setIndex(0);
      setRevealed(false);
      setDone(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due.length]);

  const current = queue[index];

  const advance = (rating: "again" | "good") => {
    if (!current) return;
    rateWord(current.hanzi, rating);
    setRevealed(false);
    setDone((d) => d + 1);
    setIndex((i) => i + 1);
  };

  if (queue.length === 0) {
    return (
      <div
        className="rounded-3xl bg-surface p-8 text-center"
        style={{ border: "1px solid var(--border)" }}
      >
        <h2 className="text-2xl font-extrabold tracking-tight mb-2">
          Nothing due.
        </h2>
        <p className="text-sm text-muted-foreground mb-5">
          Come back tomorrow or start a new lesson now.
        </p>
        <Link
          href="/today"
          className="press inline-flex items-center justify-center h-10 px-5 rounded-full bg-foreground text-background text-sm font-extrabold"
        >
          New lesson →
        </Link>
      </div>
    );
  }

  if (index >= queue.length) {
    return (
      <div
        className="rounded-3xl bg-surface p-8 text-center"
        style={{ border: "1px solid var(--border)" }}
      >
        <h2 className="text-2xl font-extrabold tracking-tight mb-2">
          Done.
        </h2>
        <p className="text-sm text-muted-foreground mb-5">
          Reviewed {done} {done === 1 ? "card" : "cards"}.
        </p>
        <Link
          href="/today"
          className="press inline-flex items-center justify-center h-10 px-5 rounded-full bg-foreground text-background text-sm font-extrabold"
        >
          Continue →
        </Link>
      </div>
    );
  }

  const progress = (done / queue.length) * 100;

  return (
    <div>
      {/* Progress + counter */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%`, background: "var(--foreground)" }}
          />
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {done} / {queue.length}
        </span>
      </div>

      {/* Card */}
      <div
        onClick={() => setRevealed((r) => !r)}
        className="cursor-pointer select-none rounded-3xl bg-surface px-6 py-12 sm:py-16 text-center"
        style={{ border: "1px solid var(--border)" }}
        key={index}
      >
        <div
          className="font-hanzi leading-none mb-8 text-foreground"
          style={{
            fontSize:
              current.hanzi.length > 2
                ? "clamp(56px, 9vw, 88px)"
                : "clamp(72px, 12vw, 120px)",
            fontWeight: 500,
          }}
        >
          {current.hanzi}
        </div>

        <div
          className={`transition-opacity duration-300 ${
            revealed ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="mb-2">
            <TonedPinyin pinyin={current.pinyin} />
          </div>
          <div className="text-foreground/80 text-base">{current.english}</div>
          {current.example && (
            <div className="mt-6 mx-auto max-w-md text-left border-t border-border pt-5">
              <div className="font-hanzi text-lg mb-1">
                {current.example.hanzi}
              </div>
              <div className="mb-1">
                <TonedPinyin pinyin={current.example.pinyin} />
              </div>
              <div className="text-sm text-muted-foreground">
                {current.example.english}
              </div>
            </div>
          )}
        </div>

        {!revealed && (
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mt-3">
            Tap to reveal
          </div>
        )}
      </div>

      {/* Listen pill — small, muted */}
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            speak(current.hanzi);
          }}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-sm font-bold text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden /> Listen
        </button>
      </div>

      {/* Again / Got it — uses the brand 3D-button shadow pattern */}
      {revealed && (
        <div className="mt-5 grid grid-cols-2 gap-2 fade-in">
          <button
            type="button"
            onClick={() => advance("again")}
            className="press h-12 rounded-full text-white text-sm font-extrabold"
            style={{
              background: "var(--cinnabar)",
              boxShadow: "0 4px 0 var(--cinnabar-deep)",
            }}
          >
            Again
          </button>
          <button
            type="button"
            onClick={() => advance("good")}
            className="press h-12 rounded-full text-white text-sm font-extrabold"
            style={{
              background: "var(--jade)",
              boxShadow: "0 4px 0 var(--jade-deep)",
            }}
          >
            Got it
          </button>
        </div>
      )}
    </div>
  );
}
