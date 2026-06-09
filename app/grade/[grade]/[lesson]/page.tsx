import { notFound } from "next/navigation";
import { grades, getLesson, type Lesson } from "@/lib/curriculum";
import {
  findAutoLesson,
  allAutoLessons,
  hskCourses,
} from "@/lib/hsk-courses";
import LessonSession from "@/components/LessonSession";

export function generateStaticParams() {
  const params: { grade: string; lesson: string }[] = [];
  for (const g of grades) {
    for (const l of g.lessons) {
      params.push({ grade: String(g.number), lesson: l.id });
    }
  }
  for (const { grade, lessonId } of allAutoLessons()) {
    params.push({ grade: String(grade), lesson: lessonId });
  }
  return params;
}

type Resolved = {
  gradeNum: number;
  lesson: Lesson;
  nextHref?: string;
};

function resolve(gradeStr: string, lessonId: string): Resolved | null {
  const gradeNum = Number(gradeStr);

  // Theme-based curriculum (HSK 1–4)
  const fromGrades = getLesson(gradeNum, lessonId);
  if (fromGrades) {
    const { grade: g, lesson: l } = fromGrades;
    const idx = g.lessons.findIndex((x) => x.id === l.id);
    const nextInGrade = g.lessons[idx + 1];
    let nextHref: string | undefined;
    if (nextInGrade) {
      nextHref = `/grade/${g.number}/${nextInGrade.id}`;
    } else {
      const nextGrade = grades.find((x) => x.number === g.number + 1);
      if (nextGrade && nextGrade.lessons.length > 0) {
        nextHref = `/grade/${nextGrade.number}/${nextGrade.lessons[0].id}`;
      }
    }
    return { gradeNum: g.number, lesson: l, nextHref };
  }

  // Auto-generated packs (HSK 5–9)
  const fromAuto = findAutoLesson(gradeNum, lessonId);
  if (fromAuto) {
    const course = hskCourses.find((c) => c.level === fromAuto.level);
    let nextHref: string | undefined;
    if (course) {
      // Flat list of all lessons in this course; pick the one after current.
      const flat = course.units.flatMap((u) =>
        u.lessons.map((e) => ({ grade: e.grade, id: e.lesson.id })),
      );
      const i = flat.findIndex((x) => x.id === lessonId);
      if (i >= 0 && i + 1 < flat.length) {
        nextHref = `/grade/${flat[i + 1].grade}/${flat[i + 1].id}`;
      }
    }
    return { gradeNum, lesson: fromAuto.lesson, nextHref };
  }

  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ grade: string; lesson: string }>;
}) {
  const { grade, lesson } = await params;
  const r = resolve(grade, lesson);
  if (!r) return { title: "Lesson · Ink" };
  return {
    title: `${r.lesson.title} · Ink`,
    description: r.lesson.subtitle,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ grade: string; lesson: string }>;
}) {
  const { grade, lesson } = await params;
  const r = resolve(grade, lesson);
  if (!r) notFound();

  // px-6 → px-3 on phone so the lesson uses the full screen width
  // (user: "make everything bigger" + "delete all the big white
  // space"). Desktop keeps the comfortable max-w-2xl + larger padding.
  return (
    <div className="mx-auto max-w-2xl px-3 sm:px-6 py-4 sm:py-12 fade-up">
      <LessonSession grade={r.gradeNum} lesson={r.lesson} nextHref={r.nextHref} />
    </div>
  );
}
