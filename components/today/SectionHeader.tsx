"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { hskCourses, type HSKCourse, type HSKCourseLevel } from "@/lib/hsk-courses";
import { readPlacement, setCurrentLevel } from "@/lib/placement";
import { tintFor } from "@/lib/level-tint";

// PlacementTest is large and only mounts when the user actually tries to
// jump above their unlocked ceiling — lazy-load it so it doesn't sit in
// the /today bundle for every page view.
const PlacementTest = dynamic(() => import("@/components/PlacementTest"), {
  ssr: false,
});

/**
 * The "premium" Duolingo-style banner that sits above the lesson path.
 * Shows the user's current section (HSK level) with progress, and acts
 * as the entry point to switch sections.
 *
 * Anatomy:
 *   ╭───────────────────────────────────────────╮
 *   │ SECTION 1 · BEGINNER                       │
 *   │                                            │
 *   │ HSK 1                                  级  │
 *   │ 你好 · 150 essentials                      │
 *   │                                            │
 *   │ ━━━━░░░░░░░░░░░░░  3 / 12 lessons          │
 *   │                                            │
 *   │ [ 切换段位 · Switch section → ]           │
 *   ╰───────────────────────────────────────────╯
 *
 * Picking a level you've already unlocked → instant switch.
 * Picking a level above your unlocked ceiling → routes through a
 * PlacementTest (10 questions, 3 lives). Pass and the level both
 * unlocks AND becomes your current section. Fail and nothing changes.
 */

const SECTION_LABELS: Record<HSKCourseLevel, { en: string; difficulty: string }> = {
  1: { en: "Beginner I",     difficulty: "Brand new" },
  2: { en: "Beginner II",    difficulty: "Easy chat" },
  3: { en: "Elementary",     difficulty: "Travel-ready" },
  4: { en: "Intermediate",   difficulty: "Working knowledge" },
  5: { en: "Upper-Intermediate", difficulty: "News & opinion" },
  6: { en: "Advanced",       difficulty: "Most native content" },
  7: { en: "Proficient I",   difficulty: "Native-adjacent" },
  8: { en: "Proficient II",  difficulty: "Classical echoes" },
  9: { en: "Sage",           difficulty: "Beyond fluency" },
};

export default function SectionHeader({
  course,
  done,
}: {
  course: HSKCourse;
  done: number;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [unlocked, setUnlocked] = useState<HSKCourseLevel>(1);
  // The level the user is currently testing into. When non-null,
  // PlacementTest is mounted for that level. On pass it calls
  // unlockLevel(testingLevel) internally (which also makes it current),
  // and onClose lets the user back out without changing anything.
  const [testingLevel, setTestingLevel] = useState<HSKCourseLevel | null>(null);

  useEffect(() => {
    setUnlocked(readPlacement().unlocked);
    const refresh = () => setUnlocked(readPlacement().unlocked);
    window.addEventListener("ink:placement", refresh);
    return () => window.removeEventListener("ink:placement", refresh);
  }, []);

  const tint = tintFor(course.level);
  const pct = course.totalLessons === 0
    ? 0
    : Math.round((done / course.totalLessons) * 100);

  return (
    <>
      {/* Tiny HSK strip — just the level chip + a thin progress line +
          a Switch button. The big card (section label, tagline, fat
          progress bar) was eating a third of the screen; shrunk to one
          short row so the lesson path starts much higher. */}
      <div className="flex items-center gap-3 mb-6 px-1">
        <span
          className="inline-flex items-center h-8 px-3 rounded-full text-[13px] font-extrabold tracking-tight text-white shrink-0"
          style={{ background: tint.solid, boxShadow: `0 4px 6px -2px ${tint.deep}` }}
        >
          HSK {course.level}
        </span>

        <div className="min-w-0 flex-1">
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{ width: `${pct}%`, background: tint.solid }}
            />
          </div>
          <div className="text-[10px] font-bold tabular-nums text-muted-foreground mt-1">
            {done} / {course.totalLessons} lessons
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="press inline-flex items-center h-8 px-3 rounded-full text-[11px] font-extrabold tracking-tight bg-surface shrink-0"
          style={{ border: "1px solid var(--border)", boxShadow: "0 4px 6px -2px var(--border)" }}
        >
          Switch →
        </button>
      </div>

      {pickerOpen && (
        <LevelPicker
          currentLevel={course.level}
          unlocked={unlocked}
          onClose={() => setPickerOpen(false)}
          onPick={(lv) => {
            if (lv === course.level) {
              setPickerOpen(false);
              return;
            }
            if (lv <= unlocked) {
              // Already unlocked — instant switch, no test.
              setCurrentLevel(lv);
              setPickerOpen(false);
              return;
            }
            // Above the ceiling — must pass a placement test for that
            // level. Close the picker and mount PlacementTest.
            setPickerOpen(false);
            setTestingLevel(lv);
          }}
        />
      )}

      {testingLevel !== null && (
        <PlacementTest
          level={testingLevel}
          onClose={() => setTestingLevel(null)}
          onPass={() => {
            // PlacementTest already calls unlockLevel(level), which sets
            // current = level and fires ink:placement. So nothing else
            // to do — just leave the test mounted so the user reads its
            // own results screen; it'll call onClose when they dismiss.
          }}
        />
      )}
    </>
  );
}

// ─── Level picker modal ─────────────────────────────────────────────

function LevelPicker({
  currentLevel,
  unlocked,
  onClose,
  onPick,
}: {
  currentLevel: HSKCourseLevel;
  unlocked: HSKCourseLevel;
  onClose: () => void;
  onPick: (lv: HSKCourseLevel) => void;
}) {
  // Portal to <body> so the modal escapes any ancestor with `transform`
  // / `overflow:hidden` (the LessonPath wrapper, the grid container,
  // etc.) and sits as a true full-viewport overlay. Without this, the
  // modal got positioned relative to its grid cell on desktop — which
  // is why it looked like a square stuck mid-page.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    // ESC to close + body scroll lock while open
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Switch section"
      className="fixed inset-0 z-[70] grid place-items-center px-5 fade-in"
      style={{
        background: "rgba(15,18,28,0.55)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-surface p-5 sm:p-6 max-h-[82vh] overflow-y-auto pop"
        style={{
          boxShadow: "0 24px 60px -20px rgba(15,18,28,0.5), 0 8px 16px -8px rgba(15,18,28,0.3)",
          border: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-extrabold mb-2 text-center">
          Switch section
        </div>
        <h2 className="text-xl font-extrabold tracking-tight text-center mb-1">
          Pick your level
        </h2>
        <p className="text-xs text-muted-foreground text-center mb-5 leading-relaxed">
          You&apos;re on HSK {currentLevel}. Lower levels switch instantly —
          higher ones run a quick 10-question placement test.
        </p>

        <ul className="space-y-2">
          {hskCourses.map((c) => {
            const isCurrent = c.level === currentLevel;
            const needsTest = c.level > unlocked;
            const label = SECTION_LABELS[c.level as HSKCourseLevel];
            return (
              <li key={c.level}>
                <button
                  type="button"
                  onClick={() => onPick(c.level as HSKCourseLevel)}
                  className="w-full text-left flex items-center gap-3 px-3 py-3 rounded-2xl hover:bg-muted/40 transition-colors group"
                  style={{
                    background: isCurrent ? "var(--breeze-soft)" : "var(--surface)",
                    border: `2px solid ${isCurrent ? "var(--breeze)" : "var(--border)"}`,
                  }}
                >
                  <div
                    className="grid place-items-center w-11 h-11 rounded-xl font-hanzi text-lg shrink-0"
                    style={{
                      background: isCurrent ? "var(--breeze)" : "var(--muted)",
                      color: isCurrent ? "white" : "var(--foreground)",
                      fontWeight: 700,
                      boxShadow: isCurrent ? "0 4px 6px -2px var(--breeze-deep)" : undefined,
                    }}
                  >
                    {c.level}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-muted-foreground">
                      Section {c.level} · {label.en}
                    </div>
                    <div className="text-sm font-extrabold tracking-tight truncate">
                      HSK {c.level} · {c.chineseLabel.split(" · ")[0]}
                    </div>
                    <div className="text-[11px] text-muted-foreground italic truncate">
                      {label.difficulty}
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="text-[10px] uppercase tracking-[0.22em] text-breeze-deep font-extrabold shrink-0">
                      Current
                    </span>
                  ) : needsTest ? (
                    <span
                      className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] font-extrabold shrink-0 px-2 py-1 rounded-full"
                      style={{
                        background: "var(--apricot-soft, var(--muted))",
                        color: "var(--apricot-deep, var(--foreground))",
                        border: "1px solid var(--apricot, var(--border))",
                      }}
                    >
                      Test out →
                    </span>
                  ) : (
                    <span
                      aria-hidden
                      className="text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all"
                    >
                      →
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
