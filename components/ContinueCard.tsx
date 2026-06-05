"use client";

import Link from "next/link";
import { useProgress, knownCount, dueWords } from "@/lib/progress";
import { getLesson } from "@/lib/curriculum";
import { Badge } from "@/components/ui/Badge";

export default function ContinueCard() {
  const last = useProgress((p) => p.last);
  const known = useProgress(() => knownCount());
  const due = useProgress(() => dueWords()).length;

  if (!last && due === 0) return null;
  const result = last ? getLesson(last.grade, last.lesson) : undefined;

  return (
    <section className="py-2 fade-up grid sm:grid-cols-2 gap-3">
      {/* Today's review */}
      {due > 0 ? (
        <Link
          href="/review"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="grid place-items-center w-12 h-12 rounded-2xl bg-cinnabar-soft font-hanzi text-2xl text-cinnabar">
              复
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="cinnabar">Today&apos;s review</Badge>
              </div>
              <div className="text-base font-medium tracking-tight">
                {due} {due === 1 ? "card" : "cards"} due
              </div>
            </div>
          </div>
          <span className="text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all">
            →
          </span>
        </Link>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-5 flex items-center gap-4 text-muted-foreground">
          <div className="grid place-items-center w-12 h-12 rounded-2xl bg-muted font-hanzi text-2xl">
            无
          </div>
          <div>
            <div className="text-xs uppercase tracking-[0.18em] mb-1">
              No reviews due
            </div>
            <div className="text-sm">Memory looks fresh.</div>
          </div>
        </div>
      )}

      {/* Continue */}
      {result ? (
        <Link
          href={`/grade/${result.grade.number}/${result.lesson.id}`}
          className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="grid place-items-center w-12 h-12 rounded-2xl bg-jade-soft text-jade-deep font-hanzi text-2xl font-semibold">
              {result.grade.hanziNumeral}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline">Continue</Badge>
                <span className="text-xs text-muted-foreground">
                  {known} known
                </span>
              </div>
              <div className="text-base font-medium tracking-tight">
                {result.grade.title} · {result.lesson.title}
              </div>
            </div>
          </div>
          <span className="text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all">
            →
          </span>
        </Link>
      ) : (
        <Link
          href="/grade/1/hello"
          className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="grid place-items-center w-12 h-12 rounded-2xl bg-cinnabar-soft text-cinnabar-deep font-hanzi text-2xl font-semibold">
              一
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline">Start</Badge>
              </div>
              <div className="text-base font-medium tracking-tight">
                Grade 1 · First Words
              </div>
            </div>
          </div>
          <span className="text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all">
            →
          </span>
        </Link>
      )}
    </section>
  );
}
