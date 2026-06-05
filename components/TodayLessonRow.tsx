"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProgress, dueWords, read, lessonMastery } from "@/lib/progress";
import { sessionMeta } from "@/lib/session";
import { nextLessonFromProgress } from "@/lib/today";

/**
 * Compact "today's lesson" action row. Replaces the old 260px-tall navy
 * hero card. Shows the same info — next lesson title, progress, start CTA —
 * but in ~96px of vertical space so the lesson path can sit right under it
 * without forcing a scroll.
 *
 * Anatomy (left → right):
 *   - color tile with grade number (the "1" badge)
 *   - lesson title + subtle subline ("3 new · ~5 min")
 *   - inline progress bar
 *   - Start button (or "Open" when nothing's due)
 */
export default function TodayLessonRow() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const dueValue = useProgress(() => dueWords()).length;
  const metaValue = useProgress(() => sessionMeta());
  const nextValue = useProgress(() => nextLessonFromProgress(read()));

  const due = mounted ? dueValue : 0;
  const meta = mounted ? metaValue : { total: 0, reviewCount: 0, newCount: 0 };
  const next = mounted ? nextValue : null;

  const mastery = next
    ? lessonMastery(next.lesson.words, `${next.grade.number}/${next.lesson.id}`)
    : null;
  const pct = mastery ? Math.round((mastery.known / mastery.total) * 100) : 0;

  const noTask = meta.total === 0 && due === 0;
  const cta = noTask ? "Open" : "Start";
  const sub =
    meta.reviewCount > 0 && meta.newCount > 0
      ? `${meta.reviewCount} review · ${meta.newCount} new · ~5 min`
      : meta.reviewCount > 0
        ? `${meta.reviewCount} review · ~5 min`
        : meta.newCount > 0
          ? `${meta.newCount} new · ~5 min`
          : "Nothing due — open anyway";

  const href = next
    ? `/grade/${next.grade.number}/${next.lesson.id}`
    : "/practice";

  return (
    <Link
      href={href}
      className="card-float group flex items-center gap-3 rounded-2xl bg-surface px-3 py-3 sm:px-4 sm:py-3.5 hover:-translate-y-0.5 transition-transform"
    >
      {/* Grade tile */}
      <div
        className="grid place-items-center w-12 h-12 rounded-xl font-hanzi text-xl shrink-0"
        style={{
          background: "var(--breeze)",
          color: "white",
          fontWeight: 700,
          boxShadow: "0 5px 9px -3px var(--breeze-deep)",
        }}
      >
        {next?.grade.number ?? 1}
      </div>

      {/* Title + sub + progress */}
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-[0.22em] text-breeze-deep font-bold mb-0.5">
          Today
        </div>
        <div className="text-sm font-extrabold tracking-tight truncate mb-1">
          {next ? next.lesson.title : "Free practice"}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-breeze transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="text-[10px] text-muted-foreground tabular-nums shrink-0">
            {sub}
          </div>
        </div>
      </div>

      {/* CTA */}
      <span
        className="shrink-0 inline-flex items-center justify-center h-10 px-4 rounded-full bg-foreground text-background text-xs font-extrabold tracking-tight group-hover:brightness-110 transition-all"
        style={{ boxShadow: "0 5px 9px -3px color-mix(in oklab, black 18%, transparent)" }}
      >
        {cta} →
      </span>
    </Link>
  );
}
