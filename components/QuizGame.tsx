"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import ConfettiBurst from "@/components/ConfettiBurst";
import { hapticTap, hapticSuccess, hapticError, hapticTriumph } from "@/lib/haptic";
import { soundCorrect, soundWrong, soundComplete } from "@/lib/sound";
import type { QuizQuestion } from "@/lib/games/brain-teaser-data";

/**
 * Reusable multi-choice quiz game. Drives the Brain Teaser and Chinese
 * Memes games — same UI, different question pools.
 *
 * Flow:
 *   intro → play (Q1, Q2, ..., Qn) → done (score + retry)
 *
 * On each Q:
 *   - Show prompt (中文 + EN translation)
 *   - 4 tappable choices
 *   - On tap → reveal correct/wrong + explanation
 *   - "下一题" button to advance
 *
 * Final screen: score + replay
 */

export type QuizConfig = {
  title: string;         // English short name (e.g. "Brain Teaser")
  titleZh: string;       // 中文 name (e.g. "脑筋急转弯")
  seal: string;          // single calligraphic hanzi for the intro
  blurb: string;         // 1-line description
  questions: QuizQuestion[];
  accent: "cinnabar" | "jade" | "plum" | "breeze";
};

const ACCENT_VARS: Record<
  QuizConfig["accent"],
  { base: string; soft: string; deep: string }
> = {
  cinnabar: { base: "var(--cinnabar)",    soft: "var(--cinnabar-soft)", deep: "var(--cinnabar-deep)" },
  jade:     { base: "var(--jade)",        soft: "var(--jade-soft)",     deep: "var(--jade-deep)" },
  plum:     { base: "var(--plum)",        soft: "var(--plum-soft)",     deep: "var(--plum-deep)" },
  breeze:   { base: "var(--breeze-deep)", soft: "var(--breeze-soft)",   deep: "var(--breeze-deep)" },
};

type Phase = "intro" | "play" | "done";

/** Fisher-Yates */
function shuffle<T>(arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function QuizGame({ config }: { config: QuizConfig }) {
  const acc = ACCENT_VARS[config.accent];
  const [phase, setPhase] = useState<Phase>("intro");
  // Shuffle question order each run so it's fresh
  const [questions] = useState(() => shuffle(config.questions));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<QuizQuestion[]>([]);

  const q = questions[idx];
  const isLast = idx === questions.length - 1;
  const total = questions.length;
  const revealed = picked !== null;

  const onPick = (i: number) => {
    if (revealed) return;
    hapticTap();
    setPicked(i);
    if (i === q.correctIdx) {
      setScore((s) => s + 1);
      hapticSuccess();
      soundCorrect();
    } else {
      hapticError();
      soundWrong();
      setWrong((w) => [...w, q]);
    }
  };

  const onNext = () => {
    hapticTap();
    if (isLast) {
      hapticTriumph();
      soundComplete();
      setPhase("done");
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  const onRetry = () => {
    hapticTap();
    setIdx(0);
    setPicked(null);
    setScore(0);
    setWrong([]);
    setPhase("intro");
  };

  // ─── Intro ──────────────────────────────────────────────────────
  if (phase === "intro") {
    return (
      <div className="mx-auto max-w-md px-5 py-5 fade-up">
        <div className="mb-3">
          <BackButton fallbackHref="/game" label="Back" variant="pill" />
        </div>
        <div
          className="rounded-3xl bg-surface p-5 text-center"
          style={{
            border: "1px solid var(--border)",
            borderLeft: `4px solid ${acc.base}`,
            boxShadow: "0 5px 9px -3px var(--border)",
          }}
        >
          {/* Title-only intro per user "尽量把所有的简介都去掉，只留
              标题就行了". Eyebrow ("Chinese Memes · 中文梗"), blurb
              paragraph, and "How to play" panel all stripped. The seal
              hanzi + title row + Play CTA is enough. */}
          <div
            className="font-hanzi text-[72px] leading-none mb-3"
            style={{ fontWeight: 600, color: acc.deep }}
          >
            {config.seal}
          </div>
          <div
            className="text-2xl font-extrabold tracking-tight mb-5"
            style={{ color: "var(--foreground)" }}
          >
            {config.titleZh}
          </div>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              setPhase("play");
            }}
            className="press inline-flex items-center justify-center h-12 px-8 rounded-full text-white text-sm font-extrabold tracking-tight"
            style={{
              background: acc.base,
              boxShadow: `0 5px 0 ${acc.deep}`,
            }}
          >
            Start →
          </button>
        </div>
      </div>
    );
  }

  // ─── Done ───────────────────────────────────────────────────────
  if (phase === "done") {
    const pct = Math.round((score / total) * 100);
    const tone =
      score === total
        ? "Perfect."
        : score / total >= 0.7
          ? "Solid."
          : score / total >= 0.4
            ? "Not bad."
            : "Take another swing.";
    return (
      <div className="mx-auto max-w-md px-5 py-5 fade-up">
        {/* Back button at top of done screen too — user "很多页面的
            返回键你还是没有加上" */}
        <div className="mb-3 text-left">
          <BackButton fallbackHref="/game" label="Back" variant="pill" />
        </div>
        <div className="text-center">
        {score === total && <ConfettiBurst />}
        <div
          className="text-[10px] uppercase tracking-[0.32em] font-extrabold mb-1"
          style={{ color: acc.deep }}
        >
          Result · 成绩
        </div>
        <div
          className="font-hanzi text-[110px] leading-none mb-3 spring"
          style={{ fontWeight: 600, color: acc.deep }}
        >
          {score === total ? "胜" : score >= total / 2 ? "好" : "再"}
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight mb-1">{tone}</h2>
        <div className="text-3xl font-extrabold tabular-nums mb-1">
          {score} / {total}
        </div>
        <div className="text-sm text-muted-foreground mb-7">{pct}% correct</div>

        {wrong.length > 0 && (
          <div className="mb-7 text-left">
            <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
              Review · 复习
            </div>
            <div className="space-y-2">
              {wrong.map((qq) => (
                <div
                  key={qq.id}
                  className="rounded-xl bg-surface px-3 py-2.5"
                  style={{ border: "1px solid var(--border)" }}
                >
                  <div className="font-hanzi text-[15px] leading-tight mb-1" style={{ fontWeight: 600 }}>
                    {qq.prompt}
                  </div>
                  <div className="text-[11px] text-jade-deep font-bold mb-1">
                    ✓ {qq.choices[qq.correctIdx]}
                  </div>
                  <div className="text-[11px] text-foreground/75 leading-relaxed">
                    {qq.explanation}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 max-w-xs mx-auto">
          <button
            type="button"
            onClick={onRetry}
            className="press inline-flex items-center justify-center h-12 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
            style={{
              background: acc.base,
              boxShadow: `0 5px 0 ${acc.deep}`,
            }}
          >
            Play again →
          </button>
          <Link
            href="/game"
            className="inline-flex items-center justify-center h-11 px-5 rounded-full text-sm font-bold text-foreground/70 hover:text-foreground"
          >
            Back to games
          </Link>
        </div>
        </div>
      </div>
    );
  }

  // ─── Play ───────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-md px-4 py-3 fade-up">
      {/* Back button on its own row — always-visible top-left pill. */}
      <div className="mb-2">
        <BackButton fallbackHref="/game" label="Back" variant="pill" />
      </div>
      <div className="flex items-center gap-3 mb-2">
        <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{
              width: `${((idx + (revealed ? 1 : 0)) / total) * 100}%`,
              background: acc.base,
            }}
          />
        </div>
        <div className="text-[12px] tabular-nums font-extrabold text-muted-foreground">
          {idx + 1}/{total}
        </div>
      </div>

      {/* Question — tightened padding */}
      <div
        key={q.id}
        className="rounded-2xl bg-surface p-3.5 mb-2 fade-up"
        style={{
          border: "1px solid var(--border)",
          borderLeft: `4px solid ${acc.base}`,
          boxShadow: "0 4px 8px -3px var(--border)",
        }}
      >
        <div
          className="text-[10px] uppercase tracking-[0.28em] font-extrabold mb-1"
          style={{ color: acc.deep }}
        >
          Question {idx + 1}
        </div>
        <div
          className="font-hanzi text-lg leading-snug mb-0.5"
          style={{ fontWeight: 600 }}
        >
          {q.prompt}
        </div>
        {q.promptEn && (
          <div className="text-[11px] text-muted-foreground italic leading-snug">
            {q.promptEn}
          </div>
        )}
      </div>

      {/* Choices — each ABCD letter gets a distinct ink-palette colour
          so the 4 options aren't a monotone wall. User: "下面那些选项
          都长得一样，感觉聚焦不到重点". A=jade, B=cinnabar, C=breeze,
          D=plum — clear visual rhythm. */}
      <div className="space-y-1.5 mb-2">
        {q.choices.map((choice, i) => {
          const isCorrect = i === q.correctIdx;
          const isPicked = picked === i;
          // Per-choice palette
          const choicePalettes = [
            { base: "var(--jade)",     deep: "var(--jade-deep)",     soft: "var(--jade-soft)" },
            { base: "var(--cinnabar)", deep: "var(--cinnabar-deep)", soft: "var(--cinnabar-soft)" },
            { base: "var(--breeze)",   deep: "var(--breeze-deep)",   soft: "var(--breeze-soft)" },
            { base: "var(--plum)",     deep: "var(--plum-deep)",     soft: "var(--plum-soft)" },
          ];
          const cp = choicePalettes[i] || choicePalettes[0];

          let bg = "var(--surface)";
          let border = `2px solid ${cp.base}55`;
          let color = "var(--foreground)";
          let mark = "";
          if (revealed) {
            if (isCorrect) {
              bg = "var(--jade-soft)";
              border = "2px solid var(--jade)";
              color = "var(--jade-deep)";
              mark = "✓";
            } else if (isPicked) {
              bg = "var(--cinnabar-soft)";
              border = "2px solid var(--cinnabar)";
              color = "var(--cinnabar-deep)";
              mark = "✗";
            } else {
              bg = "var(--background)";
              color = "var(--muted-foreground)";
              border = "1.5px solid var(--border)";
            }
          }
          return (
            <button
              key={i}
              type="button"
              onClick={() => onPick(i)}
              disabled={revealed}
              className="press w-full text-left rounded-2xl px-3 py-3 transition-all flex items-center gap-3 disabled:cursor-default"
              style={{
                background: bg,
                border,
                color,
                opacity: revealed && !isCorrect && !isPicked ? 0.5 : 1,
                boxShadow: revealed ? "none" : `0 3px 0 ${cp.deep}22`,
              }}
            >
              <span
                className="grid place-items-center w-9 h-9 rounded-full text-base font-extrabold shrink-0"
                style={{
                  background: revealed && isCorrect
                    ? "var(--jade)"
                    : revealed && isPicked
                      ? "var(--cinnabar)"
                      : cp.base,
                  color: "#fff",
                  boxShadow: revealed ? "none" : `0 2px 4px -1px ${cp.deep}66`,
                }}
              >
                {revealed && (isCorrect || isPicked)
                  ? mark
                  : String.fromCharCode(65 + i)}
              </span>
              <span
                className="font-hanzi text-base leading-snug flex-1"
                style={{ fontWeight: 600 }}
              >
                {choice}
              </span>
            </button>
          );
        })}
      </div>

      {/* Explanation panel */}
      {revealed && (
        <div
          className="rounded-2xl px-4 py-3 mb-3 fade-up"
          style={{
            background:
              picked === q.correctIdx
                ? "var(--jade-soft)"
                : "var(--cinnabar-soft)",
            border: `1.5px solid ${picked === q.correctIdx ? "var(--jade)" : "var(--cinnabar)"}`,
          }}
        >
          <div
            className="text-[10px] uppercase tracking-[0.22em] font-extrabold mb-1"
            style={{
              color:
                picked === q.correctIdx
                  ? "var(--jade-deep)"
                  : "var(--cinnabar-deep)",
            }}
          >
            {picked === q.correctIdx ? "Correct · 答对了" : "Not quite · 看解释"}
          </div>
          <div
            className="font-hanzi text-[14px] leading-relaxed mb-1"
            style={{ fontWeight: 600 }}
          >
            {q.explanation}
          </div>
          {q.explanationEn && (
            <div className="text-[11px] text-foreground/70 italic leading-relaxed">
              {q.explanationEn}
            </div>
          )}
        </div>
      )}

      {/* Next button */}
      {revealed && (
        <button
          type="button"
          onClick={onNext}
          className="press w-full inline-flex items-center justify-center h-12 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{
            background: acc.base,
            boxShadow: `0 5px 0 ${acc.deep}`,
          }}
        >
          {isLast ? "See result →" : "Next →"}
        </button>
      )}
    </div>
  );
}
