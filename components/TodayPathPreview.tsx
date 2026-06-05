"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hskCourses, type HSKCourseLevel } from "@/lib/hsk-courses";
import { readCurrentLevel } from "@/lib/placement";
import { lessonMastery, useProgress } from "@/lib/progress";

/**
 * Tiny "where you are" line under today's lesson. One row, three numbers,
 * plus a quiet link out to the full path browser. Replaces the heavy
 * lesson-by-lesson tree that used to live on /today.
 */
export default function TodayPathPreview() {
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

  if (!mounted) {
    return <div className="rounded-2xl border border-border bg-surface h-[88px]" />;
  }

  const course = hskCourses.find((c) => c.level === level) ?? hskCourses[0];

  let done = 0;
  for (const u of course.units) {
    for (const { grade, lesson } of u.lessons) {
      const m = lessonMastery(lesson.words, `${grade}/${lesson.id}`);
      if (m.complete) done++;
    }
  }
  const pct =
    course.totalLessons === 0
      ? 0
      : Math.round((done / course.totalLessons) * 100);

  return (
    <Link
      href={`/words/hsk/${course.level}`}
      className="card-float rounded-2xl bg-surface px-4 py-4 sm:px-5 sm:py-5 flex items-center gap-4 hover:border-foreground/30 transition-colors group"
    >
      <div
        className="grid place-items-center w-12 h-12 rounded-xl bg-apricot text-white font-hanzi text-2xl shrink-0"
        style={{
          boxShadow: "0 5px 9px -3px var(--apricot-deep)",
          fontWeight: 700,
        }}
      >
        {course.level}
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-[0.22em] text-apricot-deep font-bold mb-0.5">
          Your path
        </div>
        <div className="text-base font-extrabold tracking-tight mb-1.5 truncate">
          HSK {course.level} · {done} of {course.totalLessons} lessons
        </div>
        <div className="h-1 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-apricot transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <span className="text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-1 transition-all shrink-0 text-sm">
        →
      </span>
    </Link>
  );
}
