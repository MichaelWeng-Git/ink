import { notFound } from "next/navigation";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { stories, getStory } from "@/lib/stories";
import StoryViewer from "@/components/StoryViewer";

export function generateStaticParams() {
  return stories.map((s) => ({ id: s.id }));
}

export default async function StoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const story = getStory(id);
  if (!story) notFound();

  const idx = stories.findIndex((s) => s.id === story.id);
  const next = stories[idx + 1];

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/stories" label="Back" variant="pill" />
      </div>

      <header className="mb-8">
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
          HSK {story.hsk} · <span className="font-hanzi normal-case tracking-normal">{story.chineseTitle}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
          {story.title}
        </h1>
        <p className="text-muted-foreground">{story.blurb}</p>
      </header>

      <StoryViewer story={story} />

      {next && (
        <Link
          href={`/stories/${next.id}`}
          className="mt-12 block rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-colors text-right"
        >
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
            Next story →
          </div>
          <div className="font-bold text-foreground">{next.title}</div>
        </Link>
      )}
    </div>
  );
}
