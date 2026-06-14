"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import BackButton from "@/components/ui/BackButton";
import {
  hskCourses,
  getHskCourse,
  type HSKUnit,
  type HSKCourseLevel,
} from "@/lib/hsk-courses";
import { readPlacement } from "@/lib/placement";
import type { Word } from "@/lib/curriculum";
import { hapticTap, hapticSuccess } from "@/lib/haptic";
import { soundComplete } from "@/lib/sound";

// Trace canvas is heavy (hanzi-writer) — only load it when a char is
// actually opened.
const TraceExercise = dynamic(
  () => import("@/components/exercises/TraceExercise"),
  { ssr: false },
);

/**
 * Writing practice — browse by unit, then trace the characters in it.
 *
 * Hierarchy the user asked for: "先用单元划分，然后点进各个单元里，
 * 再有那些字". Level → units → characters → trace.
 *
 * Each character carries the WORD it came from, so an advanced HSK 8
 * word like 风格 shows its first char 风 with "风格 · style" beneath —
 * answering the user's confusion about why a simple-looking 风 appears
 * in HSK 8 (it's a piece of an advanced word, not a beginner char).
 */

type CharItem = {
  char: string;
  /** A representative word this character appears in, for context. */
  word: Word;
};

/** Collect unique single characters across all of a unit's words,
 *  keeping the first word each char appeared in as context. Skips
 *  non-CJK (punctuation, latin) so the grid is pure hanzi. */
function unitChars(unit: HSKUnit): CharItem[] {
  const seen = new Map<string, CharItem>();
  for (const { lesson } of unit.lessons) {
    for (const w of lesson.words) {
      for (const ch of w.hanzi) {
        // CJK unified ideographs range — skip pinyin marks, punctuation.
        if (!/[一-鿿]/.test(ch)) continue;
        if (!seen.has(ch)) seen.set(ch, { char: ch, word: w });
      }
    }
  }
  return Array.from(seen.values());
}

export default function WritingPractice() {
  const [level, setLevel] = useState<HSKCourseLevel>(1);
  const [openUnit, setOpenUnit] = useState<string | null>(null);
  const [tracing, setTracing] = useState<CharItem | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const p = readPlacement();
      setLevel((p.current ?? p.unlocked) as HSKCourseLevel);
    } catch {}
  }, []);

  const course = useMemo(() => getHskCourse(level) ?? hskCourses[0], [level]);
  const units = course.units;
  const activeUnit = units.find((u) => u.unitId === openUnit) ?? null;
  const chars = useMemo(
    () => (activeUnit ? unitChars(activeUnit) : []),
    [activeUnit],
  );

  // ── Trace overlay ──────────────────────────────────────────────
  if (tracing) {
    return (
      <div className="fade-up">
        <div className="mb-4 flex items-center justify-between">
          <BackPill
            label="Back"
            onClick={() => {
              hapticTap();
              setTracing(null);
            }}
          />
          <div className="text-xs font-bold text-muted-foreground">
            {tracing.word.pinyin} · {tracing.word.english}
          </div>
        </div>
        <div className="text-center mb-4">
          <div className="text-[11px] uppercase tracking-[0.32em] font-extrabold text-muted-foreground mb-1">
            Trace
          </div>
          <div className="text-sm font-bold">
            From{" "}
            <span className="font-hanzi text-base">{tracing.word.hanzi}</span> ·{" "}
            {tracing.word.english}
          </div>
        </div>
        <TraceExercise
          word={tracing.word}
          targetChar={tracing.char}
          onComplete={(passed) => {
            if (passed) {
              hapticSuccess();
              soundComplete();
              setDone((s) => new Set(s).add(tracing.char));
            }
            // Brief pause so the user sees the completed strokes, then
            // back to the grid.
            window.setTimeout(() => setTracing(null), 700);
          }}
        />
      </div>
    );
  }

  // ── Unit detail (character grid) ───────────────────────────────
  if (activeUnit) {
    return (
      <div className="fade-up">
        <div className="mb-4">
          <BackPill
            label="Units"
            onClick={() => {
              hapticTap();
              setOpenUnit(null);
            }}
          />
        </div>
        <header className="mb-5">
          <div className="text-[11px] uppercase tracking-[0.32em] font-extrabold text-muted-foreground mb-1">
            HSK {level} · Unit {activeUnit.gradeNumber}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {activeUnit.title}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {chars.length} characters · tap one to trace its strokes
          </p>
        </header>
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
          {chars.map((c) => {
            const isDone = done.has(c.char);
            return (
              <button
                key={c.char}
                type="button"
                onClick={() => {
                  hapticTap();
                  setTracing(c);
                }}
                className="press relative grid place-items-center rounded-2xl"
                style={{
                  aspectRatio: "1 / 1",
                  background: isDone ? "var(--jade-soft)" : "var(--surface)",
                  border: isDone
                    ? "2px solid var(--jade)"
                    : "2px solid var(--border)",
                  boxShadow: isDone
                    ? "0 3px 0 var(--jade-deep)"
                    : "0 3px 0 var(--border)",
                }}
                aria-label={`Trace ${c.char} (from ${c.word.hanzi}, ${c.word.english})`}
              >
                <span
                  className="font-hanzi"
                  style={{ fontSize: 30, fontWeight: 600, lineHeight: 1 }}
                >
                  {c.char}
                </span>
                {isDone && (
                  <span
                    aria-hidden
                    className="absolute top-1 right-1 grid place-items-center rounded-full"
                    style={{
                      width: 16,
                      height: 16,
                      background: "var(--jade)",
                      color: "#fff",
                    }}
                  >
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="4 12 10 18 20 6" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Unit list ──────────────────────────────────────────────────
  return (
    <div className="fade-up">
      <div className="mb-4">
        <BackButton fallbackHref="/practice" label="Practice" variant="pill" />
      </div>
      <header className="mb-5">
        <div className="text-[11px] uppercase tracking-[0.32em] font-extrabold text-muted-foreground mb-1">
          HSK {level}
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight">Writing</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Pick a unit, then trace each character stroke by stroke.
        </p>
      </header>

      {/* Level switcher — only across unlocked levels. */}
      <LevelChips level={level} onPick={setLevel} />

      <div className="space-y-2.5 mt-4">
        {units.map((u) => {
          const n = unitChars(u).length;
          return (
            <button
              key={u.unitId}
              type="button"
              onClick={() => {
                hapticTap();
                setOpenUnit(u.unitId);
              }}
              className="press w-full flex items-center gap-3 rounded-2xl p-3.5 text-left"
              style={{
                background: "var(--surface)",
                border: "2px solid var(--border)",
                boxShadow: "0 3px 0 var(--border)",
              }}
            >
              <span
                aria-hidden
                className="shrink-0 grid place-items-center rounded-xl font-hanzi"
                style={{
                  width: 44,
                  height: 44,
                  background: "var(--apricot-soft, #fbe6c8)",
                  color: "var(--apricot-deep, #b87a14)",
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                {u.gradeHanzi}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-extrabold tracking-tight truncate">
                  {u.title}
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  {n} characters
                </span>
              </span>
              <span aria-hidden className="text-muted-foreground">
                →
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** In-component back pill — BackButton only does router navigation,
 *  but here "back" steps between this component's own views (trace →
 *  grid → unit list) without changing the route. */
function BackPill({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-bold"
      style={{
        background: "var(--cinnabar-soft)",
        color: "var(--cinnabar-deep)",
      }}
    >
      <span aria-hidden style={{ fontSize: 15 }}>
        ←
      </span>
      {label}
    </button>
  );
}

function LevelChips({
  level,
  onPick,
}: {
  level: HSKCourseLevel;
  onPick: (l: HSKCourseLevel) => void;
}) {
  const [maxLevel, setMaxLevel] = useState<HSKCourseLevel>(1);
  useEffect(() => {
    try {
      setMaxLevel(readPlacement().unlocked as HSKCourseLevel);
    } catch {}
  }, []);
  const levels = hskCourses
    .map((c) => c.level)
    .filter((l) => l <= maxLevel);
  if (levels.length <= 1) return null;
  return (
    <div className="flex gap-1.5 flex-wrap">
      {levels.map((l) => {
        const active = l === level;
        return (
          <button
            key={l}
            type="button"
            onClick={() => {
              hapticTap();
              onPick(l);
            }}
            className="press inline-flex items-center justify-center h-8 px-3.5 rounded-full text-[12px] font-extrabold"
            style={{
              background: active ? "var(--foreground)" : "var(--surface)",
              color: active ? "var(--background)" : "var(--muted-foreground)",
              border: active ? "none" : "1.5px solid var(--border)",
            }}
          >
            HSK {l}
          </button>
        );
      })}
    </div>
  );
}
