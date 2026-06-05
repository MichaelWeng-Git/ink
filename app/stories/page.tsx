import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { stories } from "@/lib/stories";
import StoryIllustration from "@/components/StoryIllustration";

export const metadata = {
  title: "Stories · Ink",
  description: "Classic Chinese children's tales — perfect first reading.",
};

export default function StoriesIndex() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>
      <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
        STORIES · 故事
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
        Stories every Chinese kid knows.
      </h1>
      <p className="text-muted-foreground leading-relaxed max-w-2xl mb-10">
        The tortoise and the hare, the clever crow, the boy who cried wolf —
        retold in Chinese a beginner can actually read. Five minutes, one
        story, one moral.
      </p>

      <ol className="grid sm:grid-cols-2 gap-3 stagger">
        {stories.map((s, i) => (
          <li
            key={s.id}
            style={{ ["--i" as never]: i } as React.CSSProperties}
            className="fade-up"
          >
            <Link
              href={`/stories/${s.id}`}
              className="group block rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="text-base font-bold tracking-tight">
                      {s.title}
                    </h3>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-apricot-deep font-bold">HSK {s.hsk}</span>
                  </div>
                  <div className="font-hanzi text-sm text-muted-foreground mb-2">
                    {s.chineseTitle}
                  </div>
                  <p className="text-sm text-muted-foreground italic">
                    {s.moral}
                  </p>
                </div>
                <StoryIllustration kind={s.illustration} size={72} />
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
