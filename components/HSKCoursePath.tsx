"use client";

import Link from "next/link";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import type { Lesson } from "@/lib/curriculum";
import type { HSKCourse, HSKUnit } from "@/lib/hsk-courses";
import { lessonMastery, useProgress } from "@/lib/progress";
import InkBuddy from "@/components/InkBuddy";
// CourseExtras + read() were used by the now-stripped header card. Left
// out per the simplification pass.

type NodeStatus = "done" | "current" | "available";

const LEVEL_TINT: Record<
  number,
  { ink: string; bg: string; solid: string; shadow: string }
> = {
  1: { ink: "text-cinnabar-deep", bg: "bg-cinnabar-soft/40", solid: "bg-cinnabar", shadow: "var(--cinnabar-deep)" },
  2: { ink: "text-jade-deep",     bg: "bg-jade-soft/40",     solid: "bg-jade",     shadow: "var(--jade-deep)" },
  3: { ink: "text-sky-deep",      bg: "bg-sky-soft/40",      solid: "bg-sky",      shadow: "var(--sky-deep)" },
  4: { ink: "text-plum",          bg: "bg-plum-soft/40",     solid: "bg-plum",     shadow: "var(--plum-deep)" },
  5: { ink: "text-apricot-deep",  bg: "bg-apricot-soft/40",  solid: "bg-apricot",  shadow: "var(--apricot-deep)" },
  6: { ink: "text-rose-deep",     bg: "bg-rose-soft/40",     solid: "bg-rose",     shadow: "var(--rose-deep)" },
  7: { ink: "text-ocean-deep",    bg: "bg-ocean-soft/40",    solid: "bg-ocean",    shadow: "var(--ocean-deep)" },
  8: { ink: "text-forest-deep",   bg: "bg-forest-soft/40",   solid: "bg-forest",   shadow: "var(--forest-deep)" },
  9: { ink: "text-bronze-deep",   bg: "bg-bronze-soft/40",   solid: "bg-bronze",   shadow: "var(--bronze-deep)" },
};

export default function HSKCoursePath({
  course,
  showBackLink = true,
}: {
  course: HSKCourse;
  showBackLink?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useProgress((p) => p);

  const currentNodeRef = useRef<HTMLAnchorElement>(null);
  const t = LEVEL_TINT[course.level];

  // Compute status for every lesson in this course
  const statusMap = useMemo(() => {
    if (!mounted) return new Map<string, NodeStatus>();
    const map = new Map<string, NodeStatus>();
    let foundCurrent = false;
    for (const u of course.units) {
      for (const { grade, lesson } of u.lessons) {
        const key = `${grade}/${lesson.id}`;
        const m = lessonMastery(lesson.words, key);
        if (m.complete) {
          map.set(key, "done");
        } else if (!foundCurrent) {
          map.set(key, "current");
          foundCurrent = true;
        } else {
          map.set(key, "available");
        }
      }
    }
    return map;
  }, [mounted, course]);

  useEffect(() => {
    if (!mounted) return;
    // scripts/snap.sh appends ?noOnboard=1 to URLs; we use the same flag to
    // skip the auto-center scroll (so the page top is captured cleanly).
    if (typeof window !== "undefined" && window.location.search.includes("noOnboard=1")) {
      return;
    }
    const node = currentNodeRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const target =
      window.scrollY + rect.top - window.innerHeight / 2 + rect.height / 2;
    window.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
  }, [mounted]);

  // Render content immediately. Pre-mount we have no statusMap (so no
  // "done/current/available" overlay) but the lesson list itself shows.
  // This avoids the dead 60vh grey skeleton that iOS Safari sometimes
  // got stuck on when hydration was slow or partially failed.
  const done = mounted
    ? [...statusMap.values()].filter((s) => s === "done").length
    : 0;

  // Stripped per user "vocab page very messy":
  //   - "← All courses" link (redundant with parent BackButton)
  //   - big colored header card (chineseLabel eyebrow + HSK chip + tagline
  //     + progress all stacked in a card-float). Compressed to a single
  //     row: title + tiny progress chip.
  //   - italic helper paragraph "tap any lesson to begin..."
  //   - CourseExtras at the bottom (cultural stories / scenarios — they
  //     belong on /profile not here; here is for picking a lesson).
  //   - Unit banner colored tile + card-float wrapper → just a small
  //     heading row.
  return (
    <div>
      <header className="mb-6 flex items-baseline justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          HSK {course.level}
        </h1>
        <div className="text-xs tabular-nums text-muted-foreground shrink-0">
          {done} / {course.totalLessons}
        </div>
      </header>

      <div className="space-y-10">
        {course.units.map((u, ui) => (
          <UnitBlock
            key={u.unitId}
            unit={u}
            index={ui}
            statusMap={statusMap}
            currentRef={currentNodeRef}
            tint={t}
          />
        ))}
      </div>
    </div>
  );
}

function UnitBlock({
  unit,
  index,
  statusMap,
  currentRef,
  tint,
}: {
  unit: HSKUnit;
  index: number;
  statusMap: Map<string, NodeStatus>;
  currentRef: React.Ref<HTMLAnchorElement>;
  tint: { ink: string; bg: string; solid: string; shadow: string };
}) {
  return (
    <section>
      {/* Unit heading — stripped from the colored card-float + hanzi
          tile + chineseTitle eyebrow combo. Now just a small
          number-prefixed title row. The zigzag nodes below carry
          plenty of visual identity on their own. */}
      <div className="mb-5 px-1">
        <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-0.5">
          Unit {index + 1}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-base font-extrabold tracking-tight truncate">
            {unit.title}
          </div>
        </div>
      </div>

      {/* Lessons as a 3-column grid. User redirected: "为什么这个不是
          九宫格的". Was a single-column zigzag (Duolingo-style) that
          made the page very tall + only 1 lesson visible per row.
          Grid packs 3 per row, all visible at once, less scrolling. */}
      <ol className="grid grid-cols-3 gap-3">
        {unit.lessons.map((entry) => {
          const { grade, lesson } = entry;
          const key = `${grade}/${lesson.id}`;
          const status = statusMap.get(key) ?? "available";
          return (
            <li key={key} className="flex justify-center">
              <LessonNode
                grade={grade}
                lesson={lesson}
                status={status}
                tint={tint}
                ref={status === "current" ? currentRef : undefined}
              />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

type NodeProps = {
  grade: number;
  lesson: Lesson;
  status: NodeStatus;
  tint: { ink: string; bg: string; solid: string; shadow: string };
};

const LessonNode = forwardRef<HTMLAnchorElement, NodeProps>(function LessonNode(
  { grade, lesson, status, tint },
  ref,
) {
  const href = `/grade/${grade}/${lesson.id}`;
  const isDone = status === "done";
  const isCurrent = status === "current";

  const sizeCls = isCurrent
    ? "w-[84px] h-[84px] text-3xl"
    : "w-[68px] h-[68px] text-2xl";
  const visualCls = isCurrent
    ? `${tint.solid} text-white ring-4 ring-white`
    : isDone
      ? `${tint.solid} text-white`
      : "bg-background border-2 border-border text-muted-foreground";

  return (
    <Link
      ref={ref}
      href={href}
      title={`${lesson.title} — ${lesson.subtitle}`}
      className="group relative flex flex-col items-center"
    >
      {isCurrent && (
        <div className="absolute -top-9 left-1/2 -translate-x-1/2 z-20">
          <InkBuddy size={40} mood="happy" tint="var(--sky)" />
        </div>
      )}

      <div
        className={`relative grid place-items-center rounded-2xl font-hanzi font-bold transition-transform group-hover:scale-[1.04] ${sizeCls} ${visualCls}`}
        style={{
          fontWeight: 700,
          boxShadow: isCurrent || isDone ? `0 7px 15px -5px ${tint.shadow}` : undefined,
        }}
      >
        {isDone ? "✓" : isCurrent ? "课" : "·"}
      </div>

      <div className="mt-2 text-center max-w-[180px]">
        <div
          className={`text-[12px] font-extrabold leading-tight tracking-tight ${
            isCurrent || isDone ? "text-foreground" : "text-muted-foreground"
          }`}
        >
          {lesson.title}
        </div>
        {isCurrent && (
          <div className="inline-flex mt-1.5 items-center justify-center h-7 px-3 rounded-full bg-foreground text-background text-[11px] font-bold">
            Start →
          </div>
        )}
      </div>
    </Link>
  );
});
