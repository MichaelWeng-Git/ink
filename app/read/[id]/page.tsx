import { notFound } from "next/navigation";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { readers, getReader } from "@/lib/readers";
import ReaderViewer from "@/components/ReaderViewer";
import ReadingComprehension from "@/components/ReadingComprehension";

export function generateStaticParams() {
  return readers.map((r) => ({ id: r.id }));
}

export default async function ReaderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const reader = getReader(id);
  if (!reader) notFound();

  const idx = readers.findIndex((r) => r.id === reader.id);
  const next = readers[idx + 1];

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/read" label="Back" variant="pill" />
      </div>

      <header className="mb-8">
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
          <span className="font-hanzi normal-case tracking-normal">{reader.chineseTitle}</span> · HSK {reader.hsk} · {reader.minutes} MIN
        </div>
        <h1 className="text-3xl font-semibold tracking-tight mb-2">
          {reader.title}
        </h1>
        <p className="text-muted-foreground">{reader.blurb}</p>
      </header>

      <ReaderViewer reader={reader} />

      {reader.questions && reader.questions.length > 0 && (
        <div className="mt-10">
          <ReadingComprehension questions={reader.questions} />
        </div>
      )}

      <div className="border-t border-border my-12" />

      <nav className="flex items-center justify-between text-sm">
        <Link
          href="/read"
          className="text-muted-foreground hover:text-foreground transition"
        >
          ← All readings
        </Link>
        {next && (
          <Link
            href={`/read/${next.id}`}
            className="text-right text-muted-foreground hover:text-foreground transition"
          >
            <div className="text-[11px] uppercase tracking-[0.18em] mb-1">
              Next →
            </div>
            <div className="font-medium text-foreground">{next.title}</div>
          </Link>
        )}
      </nav>
    </div>
  );
}
