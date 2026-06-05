import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { scenarios } from "@/lib/scenarios";

export const metadata = {
  title: "Scenarios · Ink",
  description: "Real-world Chinese conversations: ordering, taxis, doctors.",
};

export default function ScenariosIndex() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>
      <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
        SCENARIOS
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
        Conversations you&apos;ll actually have.
      </h1>
      <p className="text-muted-foreground leading-relaxed max-w-2xl mb-10">
        Six dialogues from everyday life — ordering noodles, hailing a taxi,
        visiting a friend. Each line is tappable: hover for the sound, tap
        any character for its meaning.
      </p>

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
                <span className="font-mono text-xs text-muted-foreground w-6 tabular-nums">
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
              <span className="text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-1 transition-all">
                →
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
