import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { readers } from "@/lib/readers";
import { stories } from "@/lib/stories";
import { scenarios } from "@/lib/scenarios";
import StoryIllustration from "@/components/StoryIllustration";

export const metadata = {
  title: "Read · Ink",
  description:
    "Passages, stories, and dialogues — built from the words you already know.",
};

export default function ReadSection() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10 sm:py-14 space-y-10">
      <div>
        <div className="mb-4">
          <BackButton fallbackHref="/profile" label="Back" variant="pill" />
        </div>
      </div>
      <header>
        <div className="text-[11px] uppercase tracking-[0.22em] text-sky-deep font-bold mb-2">
          Reading
        </div>
        <h1 className="text-3xl sm:text-[40px] font-extrabold tracking-tight leading-tight mb-3">
          Read a little, every day.
        </h1>
        <p className="text-muted-foreground leading-relaxed max-w-2xl">
          Three shelves — short passages, classic stories, real-world
          dialogues. Hover any character for sound + meaning, click to add it
          to your review queue.
        </p>
      </header>

      {/* Passages */}
      <section>
        <SectionHead label="Passages · 短文" sub="Bite-size reads, one minute each" />
        <ol className="space-y-3 stagger">
          {readers.map((r, i) => (
            <li
              key={r.id}
              style={{ ["--i" as never]: i } as React.CSSProperties}
              className="fade-up"
            >
              <Link
                href={`/read/${r.id}`}
                className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-colors gap-3"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-xs text-muted-foreground w-6 tabular-nums shrink-0">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="text-base font-bold tracking-tight">
                        {r.title}
                      </h3>
                      <span className="font-hanzi text-sm text-muted-foreground">
                        {r.chineseTitle}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.18em] text-apricot-deep font-bold">HSK {r.hsk}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{r.blurb}</p>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                  {r.minutes} min
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Stories */}
      <section>
        <SectionHead label="Stories · 故事" sub="Classic tales every Chinese kid knows" />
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
                <div className="flex items-start justify-between gap-4">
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
      </section>

      {/* Scenarios */}
      <section>
        <SectionHead label="Dialogues · 场景" sub="Real-world conversations to overhear" />
        <ol className="space-y-3 stagger">
          {scenarios.map((s, i) => (
            <li
              key={s.id}
              style={{ ["--i" as never]: i } as React.CSSProperties}
              className="fade-up"
            >
              <Link
                href={`/scenarios/${s.id}`}
                className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-colors gap-3"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-xs text-muted-foreground w-6 tabular-nums shrink-0">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="text-base font-bold tracking-tight">
                        {s.title}
                      </h3>
                      <span className="font-hanzi text-sm text-muted-foreground">
                        {s.chineseTitle}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.18em] text-apricot-deep font-bold">HSK {s.hsk}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{s.setting}</p>
                  </div>
                </div>
                <span className="text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-1 transition-all shrink-0">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function SectionHead({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="mb-4">
      <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1">
        {label}
      </div>
      <div className="text-sm text-muted-foreground">{sub}</div>
    </div>
  );
}
