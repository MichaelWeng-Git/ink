"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { useProgress, dueWords, knownCount, read } from "@/lib/progress";
import { sessionMeta } from "@/lib/session";
import { nextLessonFromProgress } from "@/lib/today";
import PaperCalendar from "@/components/PaperCalendar";

export default function TodayDashboard() {
  // Hydration-safe: render zero on server / first paint, then real values
  // after mount. Avoids mismatch when localStorage has progress.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const dueValue = useProgress(() => dueWords()).length;
  const knownValue = useProgress(() => knownCount());
  const metaValue = useProgress(() => sessionMeta());
  const nextValue = useProgress(() => nextLessonFromProgress(read()));

  const due = mounted ? dueValue : 0;
  const known = mounted ? knownValue : 0;
  const meta = mounted ? metaValue : { total: 0, reviewCount: 0, newCount: 0 };
  const next = mounted ? nextValue : null;

  return (
    <div className="space-y-6 fade-up">
      {/* The single hero card — Begin today */}
      <Link
        href="/practice"
        className="glass-pill-filled group block rounded-3xl text-white p-8 sm:p-10"
      >
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[0.22em] text-white/70 mb-3">
              Today&apos;s session · ~5 min
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
              Begin today.
            </h2>
            <p className="text-white/80 text-sm sm:text-base leading-relaxed max-w-md mb-5">
              {meta.total === 0
                ? "Nothing due, nothing pending — pick something below."
                : meta.reviewCount > 0 && meta.newCount > 0
                  ? `${meta.reviewCount} review${meta.reviewCount === 1 ? "" : "s"} + ${meta.newCount} new ${meta.newCount === 1 ? "card" : "cards"}.`
                  : meta.reviewCount > 0
                    ? `${meta.reviewCount} ${meta.reviewCount === 1 ? "review is" : "reviews are"} due.`
                    : `${meta.newCount} new ${meta.newCount === 1 ? "card" : "cards"} from ${next?.lesson.title ?? "next lesson"}.`}
            </p>
            <span className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-white text-cinnabar text-sm font-bold group-hover:scale-[1.02] transition-transform">
              {meta.total === 0 ? "Open Ink" : "Begin →"}
            </span>
          </div>
          <span
            aria-hidden
            className="font-hanzi text-7xl sm:text-8xl text-white/85 leading-none select-none group-hover:rotate-[-4deg] transition-transform"
            style={{ fontWeight: 600 }}
          >
            始
          </span>
        </div>
      </Link>

      {/* Auxiliary — small, optional */}
      <div className="grid sm:grid-cols-2 gap-3">
        <Link
          href="/words"
          className="group rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/30 transition-all"
        >
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
            Your words
          </div>
          <div className="text-2xl font-extrabold tabular-nums leading-none">
            {known}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            mastered so far
          </div>
        </Link>

        <Link
          href="/pinyin"
          className="group rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/30 transition-all"
        >
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
            Tone training
          </div>
          <div className="text-base font-bold leading-tight mb-0.5">
            60 seconds, ear opens
          </div>
          <div className="text-xs text-muted-foreground">
            Listen, pick the tone
          </div>
        </Link>
      </div>

      {/* Practice paper — discreet at the bottom */}
      <div className="rounded-2xl border border-border bg-surface p-5">
        <PaperCalendar />
      </div>
    </div>
  );
}
