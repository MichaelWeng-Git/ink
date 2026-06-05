"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hskCourses, type HSKCourse } from "@/lib/hsk-courses";
import { lessonMastery, useProgress } from "@/lib/progress";

const TINTS = [
  { ink: "text-cinnabar-deep", bg: "bg-cinnabar-soft/50", solid: "bg-cinnabar", shadow: "var(--cinnabar-deep)", ring: "ring-cinnabar/30" },
  { ink: "text-jade-deep",     bg: "bg-jade-soft/50",     solid: "bg-jade",     shadow: "var(--jade-deep)",     ring: "ring-jade/30" },
  { ink: "text-sky-deep",      bg: "bg-sky-soft/50",      solid: "bg-sky",      shadow: "var(--sky-deep)",      ring: "ring-sky/30" },
  { ink: "text-plum",          bg: "bg-plum-soft/50",     solid: "bg-plum",     shadow: "var(--plum-deep)",     ring: "ring-plum/30" },
  { ink: "text-apricot-deep",  bg: "bg-apricot-soft/50",  solid: "bg-apricot",  shadow: "var(--apricot-deep)",  ring: "ring-apricot/30" },
  { ink: "text-rose-deep",     bg: "bg-rose-soft/50",     solid: "bg-rose",     shadow: "var(--rose-deep)",     ring: "ring-rose/30" },
  { ink: "text-ocean-deep",    bg: "bg-ocean-soft/50",    solid: "bg-ocean",    shadow: "var(--ocean-deep)",    ring: "ring-ocean/30" },
  { ink: "text-forest-deep",   bg: "bg-forest-soft/50",   solid: "bg-forest",   shadow: "var(--forest-deep)",   ring: "ring-forest/30" },
  { ink: "text-bronze-deep",   bg: "bg-bronze-soft/50",   solid: "bg-bronze",   shadow: "var(--bronze-deep)",   ring: "ring-bronze/30" },
];

export default function HSKCourses() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Re-render on progress change.
  useProgress((p) => p);

  return (
    <div className="space-y-3 mb-8">
      <div className="flex items-end justify-between flex-wrap gap-2 mb-2">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">
            Your courses · 课程
          </div>
          <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight leading-tight">
            Pick a level, walk its path.
          </h2>
        </div>
      </div>
      <ol className="space-y-3 stagger">
        {hskCourses.map((c, i) => (
          <li
            key={c.level}
            className="fade-up"
            style={{ ["--i" as never]: i } as React.CSSProperties}
          >
            <CourseCard course={c} tint={TINTS[i]} mounted={mounted} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function CourseCard({
  course,
  tint,
  mounted,
}: {
  course: HSKCourse;
  tint: (typeof TINTS)[number];
  mounted: boolean;
}) {
  let done = 0;
  if (mounted) {
    for (const u of course.units) {
      for (const { grade, lesson } of u.lessons) {
        const m = lessonMastery(lesson.words, `${grade}/${lesson.id}`);
        if (m.complete) done++;
      }
    }
  }
  const pct =
    course.totalLessons === 0
      ? 0
      : Math.round((done / course.totalLessons) * 100);
  const status =
    pct >= 100
      ? "Graduated"
      : pct === 0
        ? "Start here"
        : "In progress";

  return (
    <Link
      href={`/words/hsk/${course.level}`}
      className={`group block rounded-3xl border border-border ${tint.bg} p-5 sm:p-6 hover:border-foreground/30 transition-colors`}
    >
      <div className="flex items-center gap-5">
        {/* Big seal */}
        <div
          className={`grid place-items-center w-[68px] h-[68px] sm:w-20 sm:h-20 rounded-2xl ${tint.solid} text-white font-hanzi text-[40px] sm:text-[48px] shrink-0 group-hover:rotate-[-3deg] transition-transform`}
          style={{ boxShadow: `0 7px 15px -5px ${tint.shadow}`, fontWeight: 700 }}
        >
          {course.level}
        </div>

        {/* Body */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <div
              className={`text-[10px] uppercase tracking-[0.22em] font-bold ${tint.ink}`}
            >
              {course.chineseLabel}
            </div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
              · {status}
            </div>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-1">
            HSK {course.level}
          </h3>
          <p className="text-sm text-muted-foreground leading-snug mb-3 truncate">
            {course.tagline}
          </p>

          {/* Progress + counts */}
          <div className="flex items-center gap-3">
            <div className="flex-1 max-w-[280px]">
              <div className="h-1.5 rounded-full bg-background overflow-hidden">
                <div
                  className={`h-full ${tint.solid} transition-all duration-700 ease-out`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground font-semibold tabular-nums whitespace-nowrap">
              {mounted ? done : 0} / {course.totalLessons} lessons
            </div>
          </div>
        </div>

        <span className="hidden sm:block text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-1 transition-all shrink-0 text-2xl">
          →
        </span>
      </div>
    </Link>
  );
}
