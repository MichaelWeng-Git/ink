"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProgress, dueWords, read, lessonMastery } from "@/lib/progress";
import { sessionMeta } from "@/lib/session";
import { nextLessonFromProgress } from "@/lib/today";

export default function TodayLessonHero() {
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
  const pct = mastery ? Math.round((mastery.good / mastery.total) * 100) : 0;

  const subline =
    meta.total === 0 && due === 0
      ? "Nothing due. Open the lesson when you're ready."
      : meta.reviewCount > 0 && meta.newCount > 0
        ? `${meta.reviewCount} review${meta.reviewCount === 1 ? "" : "s"} + ${meta.newCount} new ${meta.newCount === 1 ? "card" : "cards"}.`
        : meta.reviewCount > 0
          ? `${meta.reviewCount} ${meta.reviewCount === 1 ? "review is" : "reviews are"} due.`
          : `${meta.newCount} new ${meta.newCount === 1 ? "card" : "cards"} from this lesson.`;

  return (
    <Link
      href={
        next
          ? `/grade/${next.grade.number}/${next.lesson.id}`
          : "/practice"
      }
      className="card-float-lg glass-pill-filled group block rounded-3xl text-white px-6 py-6 sm:px-8 sm:py-7 relative overflow-hidden min-h-[260px]"
    >
      {/* Giant brush-script hanzi anchor — the visual signature of the page.
          Bleeds off the right edge so it reads like calligraphy, not a logo. */}
      <span
        aria-hidden
        className="absolute select-none pointer-events-none text-white/80 group-hover:rotate-[-3deg] group-hover:scale-[1.02] transition-transform duration-500"
        style={{
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          // Mobile must stay inside the ~340px card; desktop can splash big
          fontSize: "clamp(120px, 22vw, 320px)",
          lineHeight: 0.85,
          fontWeight: 400,
          right: "8px",
          top: "8px",
          letterSpacing: "-0.05em",
          textShadow: "0 6px 30px rgba(0,0,0,0.18)",
          maxWidth: "55%",
        }}
      >
        始
      </span>

      {/* Soft right-side fade so the text stays readable over the hanzi */}
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 w-[58%] pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, color-mix(in oklab, var(--breeze) 25%, transparent) 0%, transparent 100%)",
        }}
      />

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 max-w-[60%]">
          <div className="text-[10px] uppercase tracking-[0.22em] text-white/65 mb-2 font-bold">
            Today&apos;s lesson · ~5 min
          </div>

          {next && (
            <div className="text-white/80 text-xs sm:text-sm font-semibold tracking-wide mb-1">
              {next.grade.title} · {next.lesson.title}
              {/* Calligraphy tag is the GRADE's Chinese title (e.g. "一年级"),
                  not the lesson's — Lesson type has no chineseTitle. Pre-fix
                  the code read next.lesson.chineseTitle which was always
                  undefined, leaving an empty span at runtime. */}
              {next.grade.chineseTitle ? (
                <span className="font-hanzi ml-1.5 text-white/65">
                  {next.grade.chineseTitle}
                </span>
              ) : null}
            </div>
          )}

          <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight leading-[1.1] mb-2">
            {meta.total === 0 && due === 0 ? "Open today." : "Begin today."}
          </h2>

          <p className="text-white/75 text-xs sm:text-sm leading-snug max-w-md mb-3">
            {subline}
          </p>

          {/* Progress bar — short, integrated, not a separate row */}
          {mastery && (
            <div className="max-w-[260px] mb-3">
              <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.18em] text-white/55 mb-1">
                <span>This lesson</span>
                <span className="tabular-nums">
                  {mastery.good} / {mastery.total}
                </span>
              </div>
              <div className="h-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-white/85 transition-all duration-700 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          <span className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white text-breeze-deep text-[13px] font-extrabold tracking-tight group-hover:scale-[1.02] transition-transform">
            {meta.total === 0 && due === 0 ? "Open Ink →" : "Start lesson →"}
          </span>
        </div>
      </div>
    </Link>
  );
}
