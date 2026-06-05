import { notFound } from "next/navigation";
import { hskCourses, type HSKCourseLevel } from "@/lib/hsk-courses";
import HSKWords from "@/components/HSKWords";
import BackButton from "@/components/ui/BackButton";

export async function generateStaticParams() {
  return hskCourses.map((c) => ({ level: String(c.level) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level } = await params;
  return {
    title: `HSK ${level} · Ink`,
    description: `Vocabulary for HSK ${level}.`,
  };
}

/**
 * /words/hsk/[level] — flat word list for the HSK level.
 *
 * Was the lesson tree (Unit/Pack zigzag/grid). User redirected:
 * "点进每个 HSK 里面，就有那个 HSK 课程的单词". The 3x3 grid on
 * /words is the navigation, and tapping a level lands you on its
 * vocabulary — not on a deeper layer of lesson packs to click through.
 * The lesson tree still exists at /grade/[level] for users who want
 * the structured path.
 */
export default async function HSKCoursePage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level } = await params;
  const n = Number(level);
  if (![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(n)) notFound();
  const course = hskCourses.find((c) => c.level === (n as HSKCourseLevel));
  if (!course) notFound();

  // Flatten every word in the course (across all units + lessons) into
  // a single list. Server-side computation keeps the client bundle
  // light. Dedupe by hanzi in case the curriculum has overlaps.
  const seen = new Set<string>();
  const words: { hanzi: string; pinyin: string; english: string }[] = [];
  for (const u of course.units) {
    for (const { lesson } of u.lessons) {
      for (const w of lesson.words) {
        if (seen.has(w.hanzi)) continue;
        seen.add(w.hanzi);
        words.push({ hanzi: w.hanzi, pinyin: w.pinyin, english: w.english });
      }
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10 sm:py-14">
      <div className="mb-4">
        <BackButton fallbackHref="/words" label="Back" variant="pill" />
      </div>
      <div className="flex items-baseline justify-between gap-4 mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          HSK {course.level}
        </h1>
        <div className="text-xs tabular-nums text-muted-foreground shrink-0">
          {words.length} words
        </div>
      </div>
      <HSKWords words={words} />
    </div>
  );
}
