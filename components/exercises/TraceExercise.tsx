"use client";

import { useEffect, useRef, useState } from "react";
import type { Word } from "@/lib/curriculum";
import { speak } from "@/lib/speak";
import { Volume2 } from "lucide-react";

/**
 * Active-writing exercise: user traces a Chinese character with their
 * finger/mouse. Powered by `hanzi-writer`'s quiz mode, which knows the
 * canonical stroke order and shape and validates each stroke against
 * the real one.
 *
 * Why this exists: every other exercise type is *recognition* (pick the
 * right meaning, pinyin, hanzi from a list). Tracing flips the loop —
 * the user has to *produce* the character, which is the gap most
 * Western Chinese-learning apps skip entirely. This is the single most
 * differentiating exercise we have.
 *
 * Scoring (lenient — was 3, loosened to 5 after user testing):
 *   - Pass if `totalMistakes < 5` for the whole character
 *   - Mistake = stroke drawn in wrong place or wrong order
 *   - User can tap "Hint" to flash the next stroke (no penalty bigger
 *     than the mistake itself — keeps it forgiving)
 *   - The threshold lives in PASS_MISTAKES below — tune there.
 *
 * Reports completion via onComplete(passed) when the quiz finishes.
 * Skip button reports onComplete(false) — counts as wrong, advances.
 */

// hanzi-writer ships with neither default-export types nor named
// types in the .d.ts we get. Stub just what we touch.
type HanziWriterModule = {
  default: {
    create: (
      target: HTMLElement,
      character: string,
      options: Record<string, unknown>,
    ) => HanziWriterInstance;
  };
};
type QuizCompleteData = { totalMistakes: number; characters?: string[] };
type HanziWriterInstance = {
  quiz: (opts?: {
    onComplete?: (data: QuizCompleteData) => void;
    onMistake?: (strokeData: unknown) => void;
    onCorrectStroke?: (strokeData: unknown) => void;
    showHintAfterMisses?: number;
    highlightOnComplete?: boolean;
  }) => void;
  cancelQuiz?: () => void;
  showCharacter?: () => void;
  hideCharacter?: () => void;
  animateCharacter?: () => void;
};

const PASS_MISTAKES = 5;

export default function TraceExercise({
  word,
  targetChar,
  onComplete,
}: {
  word: Word;
  targetChar: string;
  onComplete: (passed: boolean) => void;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriterInstance | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  // `mistakes` mirrors hanzi-writer's running tally so we can show it
  // live ("0/3 misses"). The library itself reports the final count via
  // onComplete; we increment manually on every onMistake.
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!slotRef.current) return;
    slotRef.current.innerHTML = "";
    writerRef.current = null;
    setReady(false);
    setMistakes(0);

    // Responsive square — fits in the card with breathing room.
    const wrapWidth =
      slotRef.current.parentElement?.clientWidth ?? 280;
    const size = Math.max(220, Math.min(320, wrapWidth - 24));

    (async () => {
      try {
        const mod = (await import(
          "hanzi-writer"
        )) as unknown as HanziWriterModule;
        if (cancelled || !slotRef.current) return;

        const writer = mod.default.create(slotRef.current, targetChar, {
          width: size,
          height: size,
          padding: 8,
          // Outline only — user has to write the real strokes themselves.
          // showCharacter:false means no greyed-out "fill in the lines"
          // crutch; combined with showOutline:true they see only the
          // empty silhouette, like grid paper.
          showCharacter: false,
          showOutline: true,
          strokeColor: "#0d1124",
          radicalColor: "#cc3838",
          outlineColor: "#e2e1de",
          highlightColor: "#3a8f6a",
          drawingColor: "#0d1124",
          // Brush feel — HanziWriter defaults to 4px which feels like
          // a ballpoint pen. User feedback: "笔划太细给用户的体验不
          // 是特别好". 32px gives a proper calligraphy-brush weight,
          // matching the paper-night ink theme.
          drawingWidth: 32,
          // The reference stroke (used when the writer shows a hint
          // after misses) gets matching weight so the hint reads like
          // a brush stroke, not a pencil line.
          strokeWidth: 14,
        });
        writerRef.current = writer;
        writer.quiz({
          showHintAfterMisses: 2,
          highlightOnComplete: true,
          onMistake: () => setMistakes((m) => m + 1),
          onComplete: ({ totalMistakes }) => {
            const passed = totalMistakes < PASS_MISTAKES;
            // Slight delay so the highlight-on-complete flash has a
            // moment to play before the feedback bar swallows the screen.
            window.setTimeout(() => onComplete(passed), 350);
          },
        });
        setReady(true);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Failed to load");
      }
    })();

    return () => {
      cancelled = true;
      try {
        writerRef.current?.cancelQuiz?.();
      } catch {}
    };
  }, [targetChar, onComplete]);

  // The library re-creates the writer when targetChar changes, but the
  // tracking state needs to reset alongside it. Already handled in the
  // effect above (setMistakes(0)).

  if (loadError) {
    // Graceful fall-through: don't trap the user in a busted exercise.
    return (
      <div className="text-center py-8">
        <div className="font-hanzi text-6xl mb-3" style={{ fontWeight: 600 }}>
          {targetChar}
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Couldn&apos;t load the tracer — skipping this one.
        </p>
        <button
          type="button"
          onClick={() => onComplete(true)} // be generous — not user's fault
          className="press inline-flex items-center h-10 px-5 rounded-full bg-foreground text-background text-sm font-bold"
        >
          Continue →
        </button>
      </div>
    );
  }

  const remaining = Math.max(0, PASS_MISTAKES - 1 - mistakes);

  return (
    <div className="flex flex-col items-center">
      {/* Top: word being traced — small pinyin + English so the user
          knows *what* they're writing without the answer being given
          away (the character itself isn't shown anywhere except as the
          outline they're tracing). */}
      <div className="text-center mb-3">
        <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1">
          Trace · 写
        </div>
        <div className="text-lg font-extrabold tracking-tight">
          {word.pinyin}
        </div>
        <div className="text-sm text-muted-foreground italic">
          {word.english}
        </div>
      </div>

      {/* Canvas slot — hanzi-writer paints SVG strokes in here */}
      <div
        ref={slotRef}
        className="rounded-2xl bg-background"
        style={{
          border: "2px dashed var(--border)",
          minHeight: 220,
          touchAction: "none", // critical: stop iOS from scrolling on drag
        }}
        aria-label={`Trace the character ${targetChar}`}
      />

      {/* Status row: live mistake budget + Listen + Skip */}
      <div className="flex items-center justify-between w-full mt-3 px-1">
        <button
          type="button"
          onClick={() => speak(word.hanzi)}
          aria-label="Hear pronunciation"
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[12px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden />
          Listen
        </button>

        <div className="text-[11px] font-bold text-muted-foreground tabular-nums">
          {ready ? (mistakes === 0 ? "Draw the strokes →" : `${remaining} mistakes left`) : "Loading…"}
        </div>

        <button
          type="button"
          onClick={() => {
            try { writerRef.current?.cancelQuiz?.(); } catch {}
            onComplete(false);
          }}
          className="inline-flex items-center h-8 px-3 rounded-full text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
