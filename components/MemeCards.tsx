"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { hapticTap, hapticSuccess } from "@/lib/haptic";
import { CHINESE_MEMES } from "@/lib/games/chinese-memes-data";

/**
 * Chinese-meme FLASHCARD browser. Originally I shipped this as a
 * multiple-choice quiz — user pushed back: "外国人都不知道中国的梗，
 * 然后你非要让人家答题，那人家肯定不会啊". Correct. Memes are a
 * vocabulary problem, not a comprehension problem. You can't be
 * tested on slang you've never heard.
 *
 * So this is now Quizlet-style flashcards:
 *   - FRONT: the slang term (YYDS, 内卷, 真香, etc.)
 *   - TAP   → flip
 *   - BACK : meaning + cultural context + example usage
 *
 * Progress = how many cards you've seen. No score, no wrong answers.
 * Pure "I learned a thing" feeling. Once you've gone through all of
 * them you can replay anytime — same source data still drives the
 * quiz route too (we just extract differently per surface).
 */

type MemeCard = {
  id: string;
  term: string;        // pulled from 「…」 in the original quiz prompt
  meaning: string;     // the "correct" choice from the original quiz
  meaningEn: string;   // English translation of the prompt
  explanation: string;
  explanationEn?: string;
};

function buildCards(): MemeCard[] {
  return CHINESE_MEMES.map((q) => {
    const m = q.prompt.match(/「(.+?)」/);
    const term = m?.[1] ?? q.prompt;
    return {
      id: q.id,
      term,
      meaning: q.choices[q.correctIdx],
      meaningEn: q.promptEn ?? "",
      explanation: q.explanation,
      explanationEn: q.explanationEn,
    };
  });
}

export default function MemeCards() {
  const cards = useMemo(() => buildCards(), []);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  // Track which cards have been flipped at least once — drives the
  // progress bar so the user sees "I've actually learned N of M",
  // not just "I've scrolled past N".
  const [learned, setLearned] = useState<Set<string>>(() => new Set());

  const card = cards[idx];
  const total = cards.length;
  const isLast = idx === total - 1;

  const flip = () => {
    hapticTap();
    setFlipped((f) => {
      const next = !f;
      if (next) {
        setLearned((s) => {
          if (s.has(card.id)) return s;
          const c = new Set(s);
          c.add(card.id);
          return c;
        });
      }
      return next;
    });
  };

  const next = () => {
    if (isLast) {
      hapticSuccess();
      return;
    }
    hapticTap();
    setFlipped(false);
    setIdx((i) => Math.min(total - 1, i + 1));
  };

  const prev = () => {
    if (idx === 0) return;
    hapticTap();
    setFlipped(false);
    setIdx((i) => Math.max(0, i - 1));
  };

  const learnedPct = (learned.size / total) * 100;

  return (
    <div className="mx-auto max-w-md px-4 py-4 fade-up">
      <div className="mb-3">
        <BackButton fallbackHref="/game" label="Back" variant="pill" />
      </div>

      <div className="text-center mb-3">
        <div className="text-[10px] uppercase tracking-[0.32em] text-cinnabar-deep font-extrabold mb-1">
          Chinese Memes · 中文梗
        </div>
        <div className="text-[11px] text-muted-foreground">
          Tap the card to reveal meaning · {idx + 1} / {total} · learned {learned.size}
        </div>
        <div className="h-1.5 mt-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{ width: `${learnedPct}%`, background: "var(--cinnabar)" }}
          />
        </div>
      </div>

      {/* Flashcard */}
      <button
        type="button"
        onClick={flip}
        className="rumble-tile w-full rounded-3xl text-left fade-up"
        style={{
          background: "var(--surface)",
          minHeight: "55dvh",
          padding: "24px 20px",
          boxShadow: "0 8px 22px -8px rgba(13,17,36,0.18), inset 0 1px 0 rgba(255,255,255,0.5)",
          border: "1px solid var(--border)",
        }}
        aria-label={flipped ? "Hide meaning" : "Reveal meaning"}
      >
        {!flipped ? (
          // FRONT — just the term, big and centred
          <div className="h-full flex flex-col items-center justify-center text-center" style={{ minHeight: "calc(55dvh - 48px)" }}>
            <div className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground font-bold mb-4">
              梗 · slang
            </div>
            <div
              className="font-hanzi mb-6"
              style={{
                fontSize: card.term.length <= 4 ? 64 : card.term.length <= 8 ? 44 : 32,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "var(--cinnabar-deep)",
                lineHeight: 1.1,
              }}
            >
              {card.term}
            </div>
            <div className="text-[11px] text-muted-foreground italic">
              Tap to reveal · 点击翻面
            </div>
          </div>
        ) : (
          // BACK — meaning + context + example
          <div className="fade-up" style={{ minHeight: "calc(55dvh - 48px)" }}>
            <div className="text-[10px] uppercase tracking-[0.28em] text-jade-deep font-extrabold mb-2">
              意思 · meaning
            </div>
            <div
              className="font-hanzi text-2xl leading-snug mb-1.5"
              style={{ fontWeight: 600 }}
            >
              {card.meaning}
            </div>
            {card.meaningEn && (
              <div className="text-[12px] text-muted-foreground italic leading-snug mb-4">
                {card.meaningEn}
              </div>
            )}

            <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5 mt-4">
              用法 · usage
            </div>
            <div className="font-hanzi text-[15px] leading-relaxed text-foreground/85" style={{ fontWeight: 500 }}>
              {card.explanation}
            </div>
            {card.explanationEn && (
              <div className="text-[12px] text-muted-foreground italic leading-relaxed mt-2 pt-2 border-t border-border">
                {card.explanationEn}
              </div>
            )}
          </div>
        )}
      </button>

      {/* Nav */}
      <div className="grid grid-cols-2 gap-2 mt-4">
        <button
          type="button"
          onClick={prev}
          disabled={idx === 0}
          className="press inline-flex items-center justify-center h-12 rounded-full bg-background text-foreground text-sm font-extrabold tracking-tight disabled:opacity-35 disabled:cursor-not-allowed"
          style={{ border: "1.5px solid var(--border)" }}
        >
          ← Prev
        </button>
        {isLast && learned.size === total ? (
          <Link
            href="/game"
            className="press inline-flex items-center justify-center h-12 rounded-full text-white text-sm font-extrabold tracking-tight"
            style={{
              background: "var(--jade)",
              boxShadow: "0 4px 0 var(--jade-deep)",
            }}
          >
            Done ✓
          </Link>
        ) : (
          <button
            type="button"
            onClick={next}
            disabled={isLast}
            className="press inline-flex items-center justify-center h-12 rounded-full text-white text-sm font-extrabold tracking-tight disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              background: "var(--cinnabar)",
              boxShadow: "0 4px 0 var(--cinnabar-deep)",
            }}
          >
            Next →
          </button>
        )}
      </div>
    </div>
  );
}
