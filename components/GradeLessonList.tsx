"use client";

import Link from "next/link";
import type { Grade, Lesson } from "@/lib/curriculum";
import { useProgress, lessonMastery } from "@/lib/progress";
import { gradeTheme } from "@/lib/grade-themes";
import { Badge } from "@/components/ui/Badge";

function LessonRow({
  lesson,
  index,
  grade,
  unlocked,
}: {
  lesson: Lesson;
  index: number;
  grade: Grade;
  unlocked: boolean;
}) {
  const mastery = useProgress(() =>
    lessonMastery(lesson.words, `${grade.number}/${lesson.id}`),
  );
  const inProgress = mastery.good > 0 && !mastery.complete;
  const theme = gradeTheme(grade.number);

  const inner = (
    <>
      <div className="flex items-center gap-4">
        <div
          className={`grid place-items-center w-12 h-12 rounded-2xl shrink-0 ${
            unlocked
              ? mastery.complete
                ? "bg-jade text-white"
                : `${theme.tintClass} ${theme.textClass}`
              : "bg-muted text-muted-foreground"
          } font-hanzi text-2xl font-semibold`}
        >
          {unlocked ? (
            lesson.words[0].hanzi[0]
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <rect x="4" y="11" width="16" height="10" rx="2.5" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="text-base font-bold tracking-tight">{lesson.title}</h3>
            {lesson.hsk && (
              <Badge variant="outline">HSK {lesson.hsk}</Badge>
            )}
            {mastery.complete && <Badge variant="jade">Done</Badge>}
            {inProgress && (
              <Badge variant="apricot">
                {mastery.good}/{mastery.total}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{lesson.subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-xs text-muted-foreground tabular-nums font-medium">
          {lesson.words.length} 字
        </span>
        {unlocked ? (
          <span className="text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-1 transition-all">
            →
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Locked</span>
        )}
      </div>
    </>
  );

  if (!unlocked) {
    return (
      <div
        className="group flex items-center justify-between rounded-2xl border border-dashed border-border bg-surface/40 p-4 sm:p-5 opacity-70 cursor-not-allowed gap-3"
        title="Complete the previous lesson to unlock"
      >
        {inner}
      </div>
    );
  }

  return (
    <Link
      href={`/grade/${grade.number}/${lesson.id}`}
      className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-4 sm:p-5 hover:border-foreground/30 hover:bg-muted/40 transition-colors gap-3"
    >
      {inner}
    </Link>
  );
}

export default function GradeLessonList({ grade }: { grade: Grade }) {
  const masteries = useProgress(() =>
    grade.lessons.map((l) =>
      lessonMastery(l.words, `${grade.number}/${l.id}`),
    ),
  );

  return (
    <ol className="space-y-3 stagger">
      {grade.lessons.map((l, i) => {
        const prevComplete = i === 0 ? true : masteries[i - 1].complete;
        const isFirstOfFirstGrade = grade.number === 1 && i === 0;
        const unlocked = isFirstOfFirstGrade || prevComplete;
        return (
          <li
            key={l.id}
            style={{ ["--i" as never]: i } as React.CSSProperties}
            className="fade-up"
          >
            <LessonRow
              lesson={l}
              index={i}
              grade={grade}
              unlocked={unlocked}
            />
          </li>
        );
      })}
    </ol>
  );
}
