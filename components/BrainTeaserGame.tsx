"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import {
  hapticTap,
  hapticSuccess,
  hapticError,
  hapticTriumph,
} from "@/lib/haptic";
import { BRAIN_TEASERS } from "@/lib/games/brain-teaser-data";

/**
 * Brain Teaser · 脑筋急转弯 — its own chassis, not the QuizGame skin.
 * User feedback: "脑筋急转弯也没改，你要把它改得更有趣一点" and
 * "我们的每个游戏都得非常不一样".
 *
 * Beats:
 *   1. THINKING — question card alone, 3-2-1 countdown, no choices
 *   2. CHOOSING — 4 options fade in, ticker continues, pick one
 *   3. REVEAL  — picked card flips, correct answer is celebrated, the
 *      explanation appears underneath like a punchline
 *
 * Visual identity: deep purple ground (plum) + scribble-style timer,
 * the question on a comic-style speech panel. Reads like a riddle-
 * teller, not a multiple-choice form.
 */

type Phase = "intro" | "think" | "choose" | "reveal" | "done";

const THINK_SECONDS = 3;

function shuffleQuestions<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function BrainTeaserGame() {
  // Shuffle question order per session so the second playthrough isn't
  // identical to the first.
  const deck = useMemo(() => shuffleQuestions(BRAIN_TEASERS), []);
  const [phase, setPhase] = useState<Phase>("intro");
  const [idx, setIdx] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [tick, setTick] = useState(THINK_SECONDS);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const q = deck[idx];
  const total = deck.length;

  // Drive the countdown when in THINK phase. clearInterval on cleanup.
  useEffect(() => {
    if (phase !== "think") return;
    setTick(THINK_SECONDS);
    let remaining = THINK_SECONDS;
    tickTimerRef.current = setInterval(() => {
      remaining--;
      hapticTap();
      if (remaining <= 0) {
        if (tickTimerRef.current) clearInterval(tickTimerRef.current);
        setTick(0);
        setPhase("choose");
      } else {
        setTick(remaining);
      }
    }, 1000);
    return () => {
      if (tickTimerRef.current) clearInterval(tickTimerRef.current);
    };
  }, [phase, idx]);

  const startThinking = () => {
    hapticTap();
    setPick(null);
    setPhase("think");
  };

  const choose = (i: number) => {
    if (phase !== "choose") return;
    setPick(i);
    setPhase("reveal");
    if (i === q.correctIdx) {
      hapticSuccess();
      setScore((s) => s + 1);
    } else {
      hapticError();
    }
  };

  const next = () => {
    if (idx + 1 >= total) {
      hapticTriumph();
      setPhase("done");
      return;
    }
    hapticTap();
    setIdx((i) => i + 1);
    setPick(null);
    setPhase("intro");
  };

  // --- DONE screen ----------------------------------------------------
  if (phase === "done") {
    const pct = Math.round((score / total) * 100);
    return (
      <div className="mx-auto max-w-md px-4 py-6 fade-up min-h-dvh flex flex-col">
        <div className="mb-3">
          <BackButton fallbackHref="/game" label="Back" variant="pill" />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
          <div
            className="font-hanzi"
            style={{
              fontSize: 88,
              fontFamily: "var(--font-hanzi-script), serif",
              color: "var(--plum-deep)",
            }}
          >
            谜
          </div>
          <div className="text-3xl font-extrabold tracking-tight">
            {score} / {total}
          </div>
          <p className="text-sm text-foreground/70 italic">
            {pct >= 80
              ? "脑洞大开！You think sideways like a master."
              : pct >= 50
                ? "不错。Halfway to riddle-master."
                : "脑筋急转弯不容易 — try again, the puns get easier."}
          </p>
          <div className="flex items-center gap-3 mt-4">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setIdx(0);
                setScore(0);
                setPick(null);
                setPhase("intro");
              }}
              className="press inline-flex items-center justify-center h-11 px-5 rounded-full text-white text-sm font-extrabold tracking-tight"
              style={{ background: "var(--plum)", boxShadow: "0 5px 9px -3px var(--plum-deep)" }}
            >
              Play again →
            </button>
            <Link
              href="/game"
              className="press inline-flex items-center justify-center h-11 px-4 rounded-full text-foreground text-sm font-bold border-2 border-border hover:bg-muted/40 transition-colors"
            >
              Exit
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isCorrect = pick === q.correctIdx;

  return (
    <div
      className="fixed inset-0 overflow-y-auto"
      style={{
        background:
          "linear-gradient(180deg, color-mix(in oklab, var(--plum) 14%, var(--background)) 0%, var(--background) 60%)",
      }}
    >
      <div className="mx-auto max-w-md px-4 pt-4 pb-10 fade-up flex flex-col min-h-dvh">
        {/* Header — back + progress + score */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <BackButton fallbackHref="/game" label="Back" variant="pill" />
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center h-8 px-3 rounded-full bg-surface card-float text-[11px] font-extrabold tabular-nums">
              {idx + 1} / {total}
            </span>
            <span
              className="inline-flex items-center h-8 px-3 rounded-full text-white text-[11px] font-extrabold tabular-nums"
              style={{ background: "var(--plum)" }}
            >
              {score}
            </span>
          </div>
        </div>

        {/* Question card — comic-style speech panel */}
        <div
          key={q.id}
          className="rounded-3xl card-float-lg px-5 py-7 sm:px-7 sm:py-8 relative bt-pop"
          style={{
            background:
              "linear-gradient(180deg, var(--surface) 0%, color-mix(in oklab, var(--plum) 6%, var(--surface)) 100%)",
            boxShadow:
              "0 12px 30px -10px rgba(80,50,120,0.18), inset 0 0 0 2px var(--plum)",
          }}
        >
          {/* Tag */}
          <div
            className="text-[10px] uppercase tracking-[0.36em] font-extrabold mb-3"
            style={{ color: "var(--plum-deep)" }}
          >
            脑筋急转弯  ·  riddle
          </div>

          {/* Question hanzi */}
          <div
            className="font-hanzi text-2xl sm:text-[28px] leading-relaxed mb-2"
            style={{
              fontWeight: 600,
              fontFamily: "var(--font-hanzi-serif), serif",
              color: "var(--foreground)",
            }}
          >
            {q.prompt}
          </div>

          {q.promptEn && (
            <div className="text-[12px] italic text-muted-foreground leading-snug mb-1">
              {q.promptEn}
            </div>
          )}

          {/* Phase-specific bottom strip */}
          {phase === "intro" && (
            <div className="mt-5 flex items-center justify-center">
              <button
                type="button"
                onClick={startThinking}
                className="press inline-flex items-center justify-center h-12 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
                style={{
                  background: "var(--plum)",
                  boxShadow: "0 5px 9px -3px var(--plum-deep)",
                }}
              >
                想一想  Think  →
              </button>
            </div>
          )}

          {phase === "think" && (
            <div className="mt-5 flex flex-col items-center justify-center gap-2">
              <div
                key={tick}
                className="bt-tick font-hanzi"
                style={{
                  fontSize: 56,
                  fontWeight: 700,
                  color: "var(--plum-deep)",
                  fontFamily: "var(--font-hanzi-script), serif",
                  lineHeight: 1,
                }}
              >
                {tick}
              </div>
              <div
                className="text-[10px] uppercase tracking-[0.4em] font-bold"
                style={{ color: "var(--plum-deep)" }}
              >
                think…
              </div>
            </div>
          )}
        </div>

        {/* Choices — appear in CHOOSE + REVEAL */}
        {(phase === "choose" || phase === "reveal") && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
            {q.choices.map((opt, i) => {
              const isAnswer = i === q.correctIdx;
              const isPicked = pick === i;
              const showResult = phase === "reveal";
              let style: React.CSSProperties = {
                background: "var(--surface)",
                color: "var(--foreground)",
              };
              if (showResult && isAnswer) {
                style = {
                  background: "color-mix(in oklab, var(--jade) 18%, var(--surface))",
                  boxShadow:
                    "0 1px 2px rgba(20,20,30,0.06), 0 6px 18px -6px var(--jade), inset 0 0 0 2px var(--jade)",
                  color: "var(--jade-deep, #2d6a4f)",
                };
              } else if (showResult && isPicked && !isAnswer) {
                style = {
                  background: "var(--surface)",
                  boxShadow: "inset 0 0 0 2px var(--cinnabar)",
                  color: "var(--cinnabar-deep)",
                };
              }
              const circle = "ABCD"[i] || `${i + 1}`;
              return (
                <button
                  key={`${opt}-${i}`}
                  onClick={() => choose(i)}
                  disabled={phase === "reveal"}
                  className="press card-float rounded-2xl px-4 py-4 flex items-center gap-3 text-left transition-shadow disabled:cursor-default bt-choice-in"
                  style={{ ...style, animationDelay: `${i * 60}ms` }}
                >
                  <span
                    className="inline-grid place-items-center text-[11px] font-extrabold shrink-0"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      background: "color-mix(in oklab, var(--plum) 12%, transparent)",
                      color: "var(--plum-deep)",
                    }}
                  >
                    {circle}
                  </span>
                  <span
                    className="font-hanzi text-base"
                    style={{ fontWeight: 600 }}
                  >
                    {opt}
                  </span>
                  {showResult && isAnswer && <span className="ml-auto">✓</span>}
                  {showResult && isPicked && !isAnswer && (
                    <span className="ml-auto">✗</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Reveal panel — the punchline + Next */}
        {phase === "reveal" && (
          <div className="mt-5 fade-up flex-1 flex flex-col">
            <div
              className="rounded-2xl px-4 py-4"
              style={{
                background: isCorrect
                  ? "color-mix(in oklab, var(--jade) 12%, var(--surface))"
                  : "color-mix(in oklab, var(--cinnabar) 8%, var(--surface))",
                border: `1px solid ${isCorrect ? "var(--jade)" : "var(--cinnabar)"}`,
              }}
            >
              <div
                className="text-[10px] uppercase tracking-[0.36em] font-extrabold mb-1.5"
                style={{
                  color: isCorrect ? "var(--jade-deep, #2d6a4f)" : "var(--cinnabar-deep)",
                }}
              >
                {isCorrect ? "答对了！  correct" : "笑点  punchline"}
              </div>
              <div
                className="font-hanzi text-[15px] leading-relaxed"
                style={{ fontWeight: 500 }}
              >
                {q.explanation}
              </div>
              {q.explanationEn && (
                <div className="text-[11px] italic text-muted-foreground leading-relaxed mt-2 pt-2 border-t border-border">
                  {q.explanationEn}
                </div>
              )}
            </div>

            <div className="mt-auto pt-5">
              <button
                type="button"
                onClick={next}
                className="press w-full inline-flex items-center justify-center h-12 rounded-full text-white text-sm font-extrabold tracking-tight"
                style={{
                  background: "var(--plum)",
                  boxShadow: "0 5px 9px -3px var(--plum-deep)",
                }}
              >
                {idx + 1 >= total ? "See score →" : "Next riddle →"}
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes bt-pop {
          0%   { opacity: 0; transform: translateY(8px) scale(0.985); }
          100% { opacity: 1; transform: translateY(0)   scale(1); }
        }
        .bt-pop { animation: bt-pop 380ms cubic-bezier(.16,.84,.34,1) both; }

        @keyframes bt-tick {
          0%   { opacity: 0; transform: scale(0.6); }
          30%  { opacity: 1; transform: scale(1.15); }
          100% { opacity: 1; transform: scale(1); }
        }
        .bt-tick { animation: bt-tick 480ms cubic-bezier(.2,1.4,.3,1) both; }

        @keyframes bt-choice-in {
          0%   { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .bt-choice-in { animation: bt-choice-in 320ms cubic-bezier(.22,1,.36,1) both; }
      `}</style>
    </div>
  );
}
