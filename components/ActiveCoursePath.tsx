"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hskCourses, type HSKCourse, type HSKCourseLevel } from "@/lib/hsk-courses";
import { readCurrentLevel } from "@/lib/placement";
import { useProgress } from "@/lib/progress";
import HSKCoursePath from "@/components/HSKCoursePath";

export default function ActiveCoursePath() {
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

  // Render the lesson tree immediately — no 60vh cream skeleton, no
  // wrapper header (HSKCoursePath already has its own course-level header).
  // The "switch level" link sits as a small affordance on the right.
  const course: HSKCourse =
    hskCourses.find((c) => c.level === level) ?? hskCourses[0];

  return (
    <div>
      <div className="flex justify-end mb-2">
        <Link
          href="/words"
          className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground font-bold transition-colors"
        >
          切换等级 · Switch level →
        </Link>
      </div>
      <HSKCoursePath course={course} showBackLink={false} />
    </div>
  );
}
