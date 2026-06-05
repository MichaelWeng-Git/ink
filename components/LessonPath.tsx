"use client";

import Link from "next/link";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import type { Lesson } from "@/lib/curriculum";
import { grades } from "@/lib/curriculum";
import { lessonMastery, useProgress, read } from "@/lib/progress";
import InkBuddy from "@/components/InkBuddy";

type NodeStatus = "done" | "current" | "available" | "future";

const GRADE_TINTS = [
  { ink: "text-cinnabar-deep", bg: "bg-cinnabar-soft/45", solid: "bg-cinnabar", shadow: "var(--cinnabar-deep)" },
  { ink: "text-jade-deep",     bg: "bg-jade-soft/45",     solid: "bg-jade",     shadow: "var(--jade-deep)" },
  { ink: "text-sky-deep",      bg: "bg-sky-soft/45",      solid: "bg-sky",      shadow: "var(--sky-deep)" },
  { ink: "text-plum",          bg: "bg-plum-soft/45",     solid: "bg-plum",     shadow: "var(--plum)" },
  { ink: "text-apricot-deep",  bg: "bg-apricot-soft/45",  solid: "bg-apricot",  shadow: "var(--apricot-deep)" },
];

type Tint = (typeof GRADE_TINTS)[number];

function tintFor(gradeIdx: number): Tint {
  return GRADE_TINTS[gradeIdx % GRADE_TINTS.length];
}

export default function LessonPath() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Trigger re-render on progress change
  useProgress((p) => p);

  const currentNodeRef = useRef<HTMLAnchorElement>(null);

  // Compute status for every lesson — find the FIRST uncomplete lesson; that's "current".
  const statusMap = useMemo(() => {
    if (!mounted) return new Map<string, NodeStatus>();
    const map = new Map<string, NodeStatus>();
    let foundCurrent = false;
    for (const g of grades) {
      for (const l of g.lessons) {
        const key = `${g.number}/${l.id}`;
        const m = lessonMastery(l.words, key);
        if (m.complete) {
          map.set(key, "done");
        } else if (!foundCurrent) {
          map.set(key, "current");
          foundCurrent = true;
        } else {
          // All future lessons stay tappable — user can skip ahead if they
          // already know the material.
          map.set(key, "available");
        }
      }
    }
    return map;
  }, [mounted]);

  // Auto-scroll the current node into view after mount
  useEffect(() => {
    if (!mounted) return;
    const node = currentNodeRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const target =
      window.scrollY + rect.top - window.innerHeight / 2 + rect.height / 2;
    window.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
  }, [mounted]);

  if (!mounted) {
    return (
      <div className="rounded-3xl border border-border bg-surface h-[480px] mb-8" />
    );
  }

  const lastLesson = read().last;

  return (
    <div className="space-y-8 mb-8">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">
            Your lesson path
          </div>
          <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight leading-tight">
            {lastLesson ? "Pick up where you left off." : "Start anywhere."}
          </h2>
          <p className="text-sm text-muted-foreground mt-1.5 max-w-xl">
            Tap any lesson. Already know it? Open it and breeze through — every
            lesson lets you skip if you nail the warm-up.
          </p>
        </div>
      </div>

      {grades.map((g, gi) => {
        const t = tintFor(gi);
        return (
          <section
            key={g.number}
            className={`rounded-3xl border border-border ${t.bg} p-5 sm:p-6 fade-up`}
          >
            <header className="flex items-center gap-4 mb-5">
              <div
                className={`grid place-items-center w-14 h-14 rounded-2xl ${t.solid} text-white font-hanzi text-3xl shrink-0`}
                style={{ boxShadow: `0 6px 12px -4px ${t.shadow}`, fontWeight: 700 }}
              >
                {g.hanziNumeral}
              </div>
              <div className="min-w-0">
                <div
                  className={`text-[11px] uppercase tracking-[0.22em] ${t.ink} font-bold mb-0.5`}
                >
                  Unit {g.number} · {g.chineseTitle}
                </div>
                <h3 className="text-lg font-extrabold tracking-tight truncate">
                  {g.title}
                </h3>
                <p className="text-xs text-muted-foreground italic truncate">
                  {g.tagline}
                </p>
              </div>
            </header>

            <ol className="relative">
              {g.lessons.map((l, li) => {
                const key = `${g.number}/${l.id}`;
                const status = statusMap.get(key) ?? "future";
                const offset = li % 4;
                const offsetCls = ["ml-0", "ml-12 sm:ml-20", "ml-6 sm:ml-10", "ml-12 sm:ml-20"][offset];
                return (
                  <li
                    key={l.id}
                    className={`relative ${offsetCls} ${li > 0 ? "mt-3" : ""}`}
                  >
                    <Node
                      grade={g.number}
                      lesson={l}
                      status={status}
                      tint={t}
                      ref={status === "current" ? currentNodeRef : undefined}
                    />
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

type NodeProps = {
  grade: number;
  lesson: Lesson;
  status: NodeStatus;
  tint: Tint;
};

const Node = forwardRef<HTMLAnchorElement, NodeProps>(function Node(
  { grade, lesson, status, tint },
  ref,
) {
  const href = `/grade/${grade}/${lesson.id}`;
  const isDone = status === "done";
  const isCurrent = status === "current";
  const isAvail = status === "available";

  const sealCls = isCurrent
    ? `w-[72px] h-[72px] rounded-2xl ${tint.solid} text-white text-2xl ring-4 ring-white`
    : isDone
      ? `w-[60px] h-[60px] rounded-2xl ${tint.solid} text-white text-xl`
      : isAvail
        ? "w-[60px] h-[60px] rounded-2xl bg-background border-2 border-border text-muted-foreground text-xl"
        : "w-[60px] h-[60px] rounded-2xl bg-background border-2 border-dashed border-border text-muted-foreground/60 text-xl";

  return (
    <Link
      ref={ref}
      href={href}
      className={`group flex items-center gap-4 rounded-2xl px-3 py-2 -ml-3 transition-colors ${
        isCurrent ? "bg-white shadow-[0_4px_0_rgba(0,0,0,0.05)]" : "hover:bg-white/40"
      }`}
    >
      <div className="relative shrink-0">
        {isCurrent && (
          <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-10">
            <InkBuddy size={36} mood="happy" tint="var(--sky)" />
          </div>
        )}
        <div
          className={`grid place-items-center font-hanzi font-bold ${sealCls}`}
          style={{
            fontWeight: 700,
            boxShadow: isCurrent ? `0 7px 15px -5px ${tint.shadow}` : undefined,
          }}
        >
          {isDone ? "✓" : isCurrent ? "课" : "·"}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <div
            className={`text-[10px] uppercase tracking-[0.18em] font-bold ${
              isCurrent ? "text-cinnabar-deep" : isDone ? tint.ink : "text-muted-foreground"
            }`}
          >
            {isCurrent ? "Continue" : isDone ? "Done" : isAvail ? "Open" : "Locked"}
          </div>
        </div>
        <div
          className={`text-[15px] leading-tight font-bold tracking-tight truncate ${
            isCurrent || isDone || isAvail ? "text-foreground" : "text-muted-foreground"
          }`}
        >
          {lesson.title}
        </div>
        <div
          className={`text-xs leading-snug truncate mt-0.5 ${
            isCurrent ? "text-foreground/70" : "text-muted-foreground"
          }`}
        >
          {lesson.subtitle}
        </div>
      </div>
      {isCurrent && (
        <span className="shrink-0 inline-flex items-center justify-center h-9 px-4 rounded-full bg-cinnabar text-white text-xs font-bold shadow-[0_3px_0_var(--cinnabar-deep)] group-hover:scale-[1.03] transition-transform">
          Start →
        </span>
      )}
    </Link>
  );
});
