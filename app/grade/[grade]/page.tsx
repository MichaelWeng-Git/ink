import { notFound } from "next/navigation";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { grades, getGrade } from "@/lib/curriculum";
import { gradeTheme } from "@/lib/grade-themes";
import GradeLessonList from "@/components/GradeLessonList";

export function generateStaticParams() {
  return grades.map((g) => ({ grade: String(g.number) }));
}

export default async function GradePage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade } = await params;
  const g = getGrade(Number(grade));
  if (!g) notFound();

  const theme = gradeTheme(g.number);
  const prev = grades.find((x) => x.number === g.number - 1);
  const next = grades.find((x) => x.number === g.number + 1);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/today" label="Back" variant="pill" />
      </div>

      {/* Header — quiet, with one big watermark hanzi */}
      <header className="relative mb-10 pb-8 border-b border-border">
        <div
          aria-hidden
          className={`font-hanzi absolute right-0 -top-4 leading-none select-none ${theme.textClass} opacity-25 pointer-events-none`}
          style={{ fontSize: 160, fontWeight: 600 }}
        >
          {g.hanziNumeral}
        </div>
        <div className="relative">
          <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
            GRADE {String(g.number).padStart(2, "0")} · {g.chineseTitle}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
            {g.title}
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
            {g.intro}
          </p>
        </div>
      </header>

      <GradeLessonList grade={g} />

      <nav className="flex items-center justify-between gap-3 mt-12">
        {prev ? (
          <Link
            href={`/grade/${prev.number}`}
            className="flex-1 rounded-2xl bg-surface border-2 border-border p-4 hover:bg-muted transition-colors"
          >
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
              ← Grade {prev.number}
            </div>
            <div className="font-bold text-foreground">{prev.title}</div>
          </Link>
        ) : (
          <span className="flex-1" />
        )}
        {next ? (
          <Link
            href={`/grade/${next.number}`}
            className="flex-1 rounded-2xl bg-surface border-2 border-border p-4 hover:bg-muted transition-colors text-right"
          >
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
              Grade {next.number} →
            </div>
            <div className="font-bold text-foreground">{next.title}</div>
          </Link>
        ) : (
          <span className="flex-1" />
        )}
      </nav>
    </div>
  );
}
