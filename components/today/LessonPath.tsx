"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { lessonMastery, useProgress, read } from "@/lib/progress";
import { hskCourses, type HSKCourse, type HSKCourseLevel } from "@/lib/hsk-courses";
import { readCurrentLevel } from "@/lib/placement";
import { tintFor, type LevelTint } from "@/lib/level-tint";
import SectionHeader from "@/components/today/SectionHeader";
import InkBuddy from "@/components/InkBuddy";

// Decorations that fill the empty side of the winding path, Duolingo-style
// (where Duo the owl, chests and signposts line the trail). We rotate the
// mascot mood + tint so it feels alive, not stamped.
const DECO_MOODS = ["happy", "wave", "idle", "wink"] as const;
const DECO_TINTS = [
  "var(--plum)",
  "var(--apricot)",
  "var(--jade)",
  "var(--cinnabar)",
];

/**
 * Duolingo-style lesson path. The whole page IS this — no hero card, no
 * feed list. The user opens /today and sees a single column of circular
 * lesson nodes, staggered left/center/right to feel like a winding road.
 *
 *   ╭─╮
 *   │1│ ← done
 *   ╰─╯
 *     ╲
 *      ╭─╮
 *      │2│ ← done
 *      ╰─╯
 *        ╱
 *   ╭─╮
 *   │3│ ← CURRENT (highlighted, pulses, has "Start" callout)
 *   ╰─╯
 *     ╲
 *      ⊝   ← locked
 *
 * Tapping a node goes DIRECTLY to /grade/[grade]/[id]. No middle pages.
 * No "lesson hub" that bounces you elsewhere.
 */

type NodeStatus = "done" | "current" | "available" | "locked";

/**
 * Smooth sine-wave winding pattern instead of the old 4-position cluster
 * (`center, right, center, left`). The cluster version made the gaps
 * uneven — right-staggered nodes felt squished, left-staggered nodes
 * felt sparse, depending on where your eye started. A sine sweep means
 * EVERY gap is the same diagonal distance, which is what Duolingo
 * actually does on its path.
 *
 * 8-step cycle: 0, 40, 56, 40, 0, -40, -56, -40 px.
 * Peak amplitude is small enough (±56px) that the column stays narrow
 * and readable on both mobile and desktop.
 */
function getStaggerOffset(i: number): { x: number } {
  // 4-step square-ish swing (left, center, right, center) with a wide
  // amplitude so the path actually USES the screen width instead of
  // hugging the middle. Duolingo swings nearly edge to edge.
  const amplitude = 96;
  const pattern = [-1, 0, 1, 0]; // L, C, R, C …
  const x = Math.round(pattern[i % pattern.length] * amplitude);
  return { x };
}

export default function LessonPath() {
  const [mounted, setMounted] = useState(false);
  const [level, setLevel] = useState<HSKCourseLevel>(1);

  useEffect(() => {
    setMounted(true);
    setLevel(readCurrentLevel());
    const refresh = () => setLevel(readCurrentLevel());
    window.addEventListener("ink:placement", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:placement", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useProgress((p) => p);

  const course: HSKCourse =
    hskCourses.find((c) => c.level === level) ?? hskCourses[0];

  const tint = tintFor(course.level);

  // Flatten units → list of lessons + compute status for each
  const flat: { grade: number; id: string; title: string; hanzi: string; unit: string }[] = [];
  for (const u of course.units) {
    for (const { grade, lesson } of u.lessons) {
      flat.push({
        grade,
        id: lesson.id,
        title: lesson.title,
        hanzi: lesson.words[0]?.hanzi[0] ?? "?",
        unit: u.title,
      });
    }
  }

  // Compute status per lesson — done if mastery.complete, else first
  // non-done is "current", everything after is "available" (we don't
  // hard-lock since Ink's whole point is anti-gating).
  const statuses: NodeStatus[] = [];
  let foundCurrent = false;
  for (const l of flat) {
    if (!mounted) {
      statuses.push("available");
      continue;
    }
    const m = lessonMastery(
      course.units
        .flatMap((u) => u.lessons)
        .find((x) => x.grade === l.grade && x.lesson.id === l.id)
        ?.lesson.words ?? [],
      `${l.grade}/${l.id}`,
    );
    if (m.complete) statuses.push("done");
    else if (!foundCurrent) {
      statuses.push("current");
      foundCurrent = true;
    } else statuses.push("available");
  }

  // Used to be: auto-scrollIntoView the current node on mount. Removed
  // because it jumped users PAST the section banner and the Ink-only
  // feature strip at the top — they'd never see those without scrolling
  // back up. Duolingo also starts at top; the bouncing START tooltip is
  // enough to direct the eye down to the current node.
  const currentNodeRef = useRef<HTMLDivElement>(null);

  const done = statuses.filter((s) => s === "done").length;

  // Tracking the last lesson the user touched lets us nudge them right
  // back to it on return visits, beyond just "first not-done".
  const last = mounted ? read().last : undefined;

  // Render the WHOLE level path — each HSK level only has ~5-8 lessons,
  // so this is short, not the "scroll forever" curriculum. No window, no
  // "+more" button: scrolling naturally reveals the next nodes, the way
  // the user asked for. The dotted connectors are drawn with exact SVG
  // lines (no rotate-guessing) so they actually land on the next node.
  const items = flat.map((lesson, idx) => ({ lesson, idx }));
  const NODE_H = 84; // node height (must match LessonNode)
  const GAP = 30;    // px between node bottom and next node top

  return (
    // id="path" — the TodayHero "Today's lesson" tile links to
    // /today#path; without this anchor the tap silently no-scrolled.
    <div className="pb-4" id="path">
      <SectionHeader course={course} done={done} />

      {/* pt-8 gives the first node's floating START bubble room so it
          doesn't collide with the HSK strip above. */}
      <div className="relative flex flex-col items-center pt-8" style={{ gap: GAP }}>
        {items.map(({ lesson, idx }, p) => {
          const status = statuses[idx];
          const stagger = getStaggerOffset(idx);
          const isCurrent = status === "current";
          const isLastTouched =
            last?.grade === lesson.grade && last?.lesson === lesson.id;

          // Exact connector: an SVG whose origin sits at this node's
          // bottom-center; line goes to the next node's top-center
          // (dx across, GAP down). No rotation math = no misalignment.
          const nextItem = items[p + 1];
          const dx = nextItem
            ? getStaggerOffset(nextItem.idx).x - stagger.x
            : 0;

          // Mascot decoration on the EMPTY side of an extreme node, so the
          // bare half of the screen gets filled (Duolingo lines its path
          // with characters). Left-shifted node → buddy on the right;
          // right-shifted node → buddy on the left. Skip centered nodes.
          const decorate = stagger.x !== 0;
          const buddySide: "left" | "right" = stagger.x > 0 ? "left" : "right";
          const deco = Math.floor(p / 2);

          return (
            <div
              key={lesson.id}
              ref={isCurrent ? currentNodeRef : undefined}
              style={{ transform: `translateX(${stagger.x}px)`, zIndex: items.length - p }}
              className="relative"
            >
              {decorate && (
                <div
                  aria-hidden
                  className="absolute top-1/2 -translate-y-1/2 pointer-events-none select-none opacity-90"
                  style={
                    buddySide === "left"
                      ? { right: "100%", marginRight: 14 }
                      : { left: "100%", marginLeft: 14 }
                  }
                >
                  <InkBuddy
                    size={48}
                    mood={DECO_MOODS[deco % DECO_MOODS.length]}
                    tint={DECO_TINTS[deco % DECO_TINTS.length]}
                  />
                </div>
              )}

              {nextItem && (
                <svg
                  aria-hidden
                  className="absolute pointer-events-none overflow-visible"
                  style={{ top: NODE_H, left: "50%", width: 1, height: GAP, transform: "translateX(-50%)", zIndex: -1 }}
                >
                  <line
                    x1={0}
                    y1={0}
                    x2={dx}
                    y2={GAP}
                    stroke={`color-mix(in oklab, ${tint.solid} 55%, var(--foreground))`}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeDasharray="0.1 13"
                  />
                </svg>
              )}

              <LessonNode
                href={`/grade/${lesson.grade}/${lesson.id}`}
                hanzi={lesson.hanzi}
                status={status}
                title={lesson.title}
                tint={tint}
              />

              {isCurrent && (
                <div
                  className="absolute left-1/2 -translate-x-1/2 -top-11 whitespace-nowrap pointer-events-none z-10"
                  style={{ animation: "bounce-slow 1.6s ease-in-out infinite" }}
                >
                  <div
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-foreground text-background text-[11px] font-extrabold tracking-tight"
                    style={{
                      boxShadow: "0 5px 9px -3px color-mix(in oklab, black 20%, transparent)",
                    }}
                  >
                    {isLastTouched ? "CONTINUE" : "START"}
                  </div>
                  <div
                    className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45 bg-foreground"
                    aria-hidden
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translate(-50%, 0); }
          50%      { transform: translate(-50%, -4px); }
        }
        @keyframes node-pulse-tint {
          0%   { box-shadow: 0 0 0 0   color-mix(in oklab, var(--pulse-color, var(--breeze)) 35%, transparent); }
          70%  { box-shadow: 0 0 0 14px color-mix(in oklab, var(--pulse-color, var(--breeze)) 0%,  transparent); }
          100% { box-shadow: 0 0 0 0   color-mix(in oklab, var(--pulse-color, var(--breeze)) 0%,  transparent); }
        }
      `}</style>
    </div>
  );
}

// ─── Single lesson node ──────────────────────────────────────────────

function LessonNode({
  href,
  hanzi,
  status,
  title,
  tint,
}: {
  href: string;
  hanzi: string;
  status: NodeStatus;
  title: string;
  tint: LevelTint;
}) {
  const inner = (
    <>
      <div
        className="relative grid place-items-center w-[92px] h-[84px] rounded-[24px] font-hanzi text-[36px] leading-none transition-all duration-200 group-hover:-translate-y-0.5 group-active:translate-y-0.5"
        style={getNodeStyle(status, tint)}
      >
        {status === "done" ? (
          // 成 (chéng, "achieved/mastered") — a brand-aligned mark
          // instead of the generic green check. The previous Duolingo-
          // jade check clashed with Ink's honey/cinnabar palette and
          // read as "system UI", not "you mastered this". A confident
          // hanzi in cinnabar-deep on a honey background looks like a
          // calligrapher's seal — exactly the metaphor the app wants.
          // User: "那个打勾的样式现在非常丑".
          <span
            className="font-hanzi"
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: "var(--cinnabar-deep)",
              lineHeight: 1,
              letterSpacing: "-0.03em",
            }}
            aria-hidden
          >
            成
          </span>
        ) : status === "locked" ? (
          // Padlock
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
        ) : (
          <span style={{ fontWeight: 700 }}>{hanzi}</span>
        )}

        {/* Soft pulsing ring around the current node — tinted to match
            the level, so HSK 1 throbs in cinnabar, HSK 2 in jade, etc. */}
        {status === "current" && (
          <span
            aria-hidden
            className="absolute inset-0 rounded-[24px]"
            style={{
              boxShadow: `0 0 0 6px color-mix(in oklab, ${tint.solid} 20%, transparent)`,
              animation: "node-pulse-tint 1.8s ease-out infinite",
              ["--pulse-color" as string]: tint.solid,
            }}
          />
        )}
      </div>
      {/* Title shows only on hover/focus — keeps the path clean like the
          sketch (just nodes + dotted connectors), but still discoverable. */}
      <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1.5 text-[11px] text-center text-muted-foreground font-bold max-w-[120px] truncate opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity pointer-events-none">
        {title}
      </div>
    </>
  );

  if (status === "locked") {
    return (
      <div
        className="group relative inline-flex flex-col items-center opacity-50 cursor-not-allowed"
        aria-label={`${title} (locked)`}
      >
        {inner}
      </div>
    );
  }
  return (
    <Link
      href={href}
      className="group relative inline-flex flex-col items-center"
      aria-label={title}
    >
      {inner}
    </Link>
  );
}

function getNodeStyle(status: NodeStatus, tint: LevelTint): React.CSSProperties {
  switch (status) {
    case "done":
      // Honey-cream face + cinnabar 成 stamp — looks like a brushed
      // ink seal, matches the rest of the brand. The previous solid
      // jade made every "done" node scream like a Duolingo checkbox
      // and broke the warm cream + cinnabar palette the rest of the
      // app uses. Hard ledge in cinnabar-deep for the press feel.
      return {
        background: "var(--cinnabar-soft)",
        color: "var(--cinnabar-deep)",
        boxShadow: "0 6px 0 var(--cinnabar-deep)",
        border: "2.5px solid var(--cinnabar-deep)",
      };
    case "current":
      // Current lesson takes the LEVEL color — HSK 1 cinnabar, HSK 2
      // jade, etc. The page color-codes itself by what you're learning.
      return {
        background: tint.solid,
        color: "white",
        boxShadow: `0 8px 18px -6px ${tint.deep}`,
        border: `3px solid ${tint.deep}`,
      };
    case "locked":
      return {
        background: "var(--muted)",
        color: "var(--muted-foreground)",
        boxShadow: "0 6px 12px -4px var(--border)",
        border: "3px solid var(--border)",
      };
    default:
      // Available (upcoming) nodes carry a SOFT tint of the level color
      // so the whole path reads as colored — the user noticed it had
      // gone all-white. Soft fill + tinted border + tinted bottom edge.
      return {
        background: tint.soft,
        color: tint.deep,
        boxShadow: `0 6px 12px -4px color-mix(in oklab, ${tint.solid} 35%, var(--border))`,
        border: `3px solid color-mix(in oklab, ${tint.solid} 45%, var(--border))`,
      };
  }
}
