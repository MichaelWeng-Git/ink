"use client";

import { useEffect, useMemo, useState } from "react";
import { generatePuzzle, nextSeed, type Puzzle } from "@/lib/idiom-fill";
import { giftKindLabel } from "@/lib/daily-gift";

type Stage = "playing" | "revealed";

export default function IdiomFill() {
  const [seed, setSeed] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>("playing");
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(0);
  const [splash, setSplash] = useState(0);

  useEffect(() => {
    setSeed(nextSeed());
  }, []);

  const puzzle = useMemo<Puzzle | null>(() => {
    if (seed === null) return null;
    return generatePuzzle(seed);
  }, [seed]);

  useEffect(() => {
    setStage("playing");
    setPick(null);
  }, [puzzle]);

  const choose = (idx: number) => {
    if (!puzzle || stage === "revealed") return;
    setPick(idx);
    setStage("revealed");
    const correct = idx === puzzle.correctIdx;
    setScore((s) => ({
      right: s.right + (correct ? 1 : 0),
      total: s.total + 1,
    }));
    if (correct) {
      setCombo((c) => {
        const next = c + 1;
        setBest((b) => Math.max(b, next));
        return next;
      });
      setSplash((s) => s + 1);
    } else {
      setCombo(0);
    }
  };

  const next = () => setSeed(nextSeed());

  if (!puzzle) {
    return (
      <div className="rounded-3xl card-float bg-surface px-6 py-10 text-center">
        <div className="font-hanzi text-3xl text-foreground/30 spring">…</div>
      </div>
    );
  }

  const correct = stage === "revealed" && pick === puzzle.correctIdx;
  const label = giftKindLabel(puzzle.source.kind);

  return (
    <div className="space-y-5">
      {/* Scroll-open animation — declared once at top, applied to the
          scroll section below via key change so each new puzzle re-runs
          the "unfurl" cue. Gives the game ceremony per user feedback
          ("感觉非常基础" → make it feel like an artifact). */}
      <style>{`
        @keyframes idiomScrollOpen {
          0%   { opacity: 0; transform: scaleY(0.6); transform-origin: top; filter: blur(2px); }
          100% { opacity: 1; transform: scaleY(1);   filter: blur(0); }
        }
        .idiom-scroll { animation: idiomScrollOpen 520ms cubic-bezier(.22,1,.36,1) both; }
      `}</style>
      {/* Status row */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-surface card-float text-[11px] font-extrabold tabular-nums">
            <span className="text-muted-foreground">SCORE</span>
            <span>
              {score.right}/{score.total}
            </span>
          </span>
          {combo >= 2 && (
            <span
              key={splash}
              className="spring inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11px] font-extrabold tabular-nums text-white"
              style={{
                background: "var(--apricot)",
                boxShadow: `0 4px 14px -5px var(--apricot)`,
              }}
            >
              <span className="font-hanzi">连</span>
              <span>{combo}</span>
            </span>
          )}
          {best >= 3 && (
            <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-surface card-float text-[11px] font-extrabold tabular-nums">
              <span className="text-muted-foreground">BEST</span>
              <span style={{ color: "var(--apricot-deep)" }}>{best}</span>
            </span>
          )}
        </div>
      </div>

      {/* The idiom — presented as a hanging scroll (立轴): cream paper
          ground, vertical seal columns at the sides, brushed eyebrow
          at top. Reads as a piece of art, not a UI card. User said the
          old version "感觉非常基础". */}
      <section
        key={puzzle.source.hanzi}
        className="relative card-float-lg rounded-3xl px-6 py-8 sm:px-10 sm:py-10 idiom-scroll"
        style={{
          background:
            "linear-gradient(180deg, #fbf5e6 0%, #f3ead3 100%)",
          boxShadow:
            "0 12px 30px -12px rgba(80,50,20,0.18), inset 0 0 0 1px rgba(168,118,40,0.15)",
        }}
      >
        {/* Vertical brushed bars at the edges — scroll-rod feel */}
        <span
          aria-hidden
          className="absolute top-0 bottom-0 left-0 w-1.5"
          style={{
            background:
              "linear-gradient(180deg, var(--cinnabar-deep) 0%, var(--cinnabar) 50%, var(--cinnabar-deep) 100%)",
            borderTopLeftRadius: 24,
            borderBottomLeftRadius: 24,
          }}
        />
        <span
          aria-hidden
          className="absolute top-0 bottom-0 right-0 w-1.5"
          style={{
            background:
              "linear-gradient(180deg, var(--cinnabar-deep) 0%, var(--cinnabar) 50%, var(--cinnabar-deep) 100%)",
            borderTopRightRadius: 24,
            borderBottomRightRadius: 24,
          }}
        />

        <div className="text-center mb-6">
          <div
            className="font-hanzi text-[11px] tracking-[0.4em] font-bold"
            style={{ color: "var(--cinnabar-deep)" }}
          >
            {label.zh}  ·  填空
          </div>
        </div>

        <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-3 mb-4">
          {puzzle.display.map((ch, i) => {
            const isBlank = i === puzzle.blankIndex;
            const showFilled = stage === "revealed" && isBlank;
            return (
              <span
                key={i}
                className="font-hanzi inline-grid place-items-center"
                style={{
                  width: 64,
                  height: 64,
                  fontSize: 42,
                  fontWeight: 500,
                  fontFamily: "var(--font-hanzi-serif), 'Noto Serif SC', serif",
                  color: showFilled
                    ? correct
                      ? "var(--jade-deep, #2d6a4f)"
                      : "var(--cinnabar-deep)"
                    : "#1c1a17",
                  background: isBlank
                    ? "rgba(168,118,40,0.06)"
                    : "transparent",
                  borderRadius: 10,
                  borderBottom: isBlank
                    ? "2px dashed rgba(168,118,40,0.4)"
                    : "none",
                  transition: "color 240ms ease, background 240ms ease",
                }}
              >
                {showFilled ? puzzle.answer : ch}
              </span>
            );
          })}
        </div>

        {/* Reveal panel — pinyin, English, "context" line from note */}
        {stage === "revealed" && (
          <div className="text-center mt-5 fade-in space-y-1">
            <p
              className="text-sm font-medium tabular-nums"
              style={{ color: "rgba(28,26,23,0.72)" }}
            >
              {puzzle.source.pinyin}
            </p>
            <p
              className="text-sm italic"
              style={{ color: "rgba(28,26,23,0.78)" }}
            >
              「{puzzle.source.english}」
            </p>
            {puzzle.source.note && (
              <p
                className="text-[12px] pt-2 mt-2 inline-block"
                style={{
                  color: "rgba(28,26,23,0.6)",
                  borderTop: "1px solid rgba(168,118,40,0.25)",
                  maxWidth: 320,
                  lineHeight: 1.55,
                }}
              >
                {puzzle.source.note}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 4 option buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {puzzle.options.map((opt, i) => {
          const showAnswer = stage === "revealed";
          const isAnswer = i === puzzle.correctIdx;
          const isPicked = pick === i;
          let style: React.CSSProperties = { background: "var(--surface)" };
          if (showAnswer && isAnswer) {
            style = {
              background: "var(--apricot-soft)",
              boxShadow: `0 1px 2px rgba(20,20,30,0.06), 0 6px 18px -6px var(--apricot), inset 0 0 0 2px var(--apricot)`,
              color: "var(--apricot-deep)",
            };
          } else if (showAnswer && isPicked) {
            style = {
              background: "var(--surface)",
              boxShadow: `inset 0 0 0 2px color-mix(in oklab, var(--tone-4) 40%, transparent)`,
              color: "var(--tone-4)",
            };
          }
          return (
            <button
              key={`${opt}-${i}`}
              onClick={() => choose(i)}
              disabled={stage === "revealed"}
              className="card-float rounded-2xl py-5 transition-shadow disabled:cursor-default font-hanzi"
              style={{ ...style, fontWeight: 600, fontSize: 32 }}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {/* Next */}
      {stage === "revealed" && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={next}
            className="glass-pill-filled glass-pill-filled-apricot inline-flex items-center justify-center gap-1.5 h-11 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
