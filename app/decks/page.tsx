import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { decks } from "@/lib/hsk-decks";
import { Seal } from "@/components/InkMotifs";

const HANZI_NUMERALS: Record<number, string> = {
  1: "一",
  2: "二",
  3: "三",
  4: "四",
  5: "五",
  6: "六",
};

const SEAL_TINTS = [
  "text-cinnabar-deep",
  "text-jade-deep",
  "text-sky-deep",
  "text-plum",
  "text-apricot-deep",
];

export const metadata = {
  title: "HSK Decks · Ink",
  description: "The official HSK 1 and HSK 2 word lists, as practice decks.",
};

export default function DecksIndex() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>
      <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">HSK</div>
      <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-3">
        Study by exam level.
      </h1>
      <p className="text-muted-foreground leading-relaxed max-w-2xl mb-10">
        The official HSK lists, exactly as they appear on the test. Use these
        when you want raw breadth — flat decks, no narrative, just the words.
      </p>

      <div className="border-t border-border mb-8" />

      <ol className="space-y-3 stagger">
        {decks.map((d, i) => (
          <li
            key={d.id}
            style={{ ["--i" as never]: i } as React.CSSProperties}
            className="fade-up"
          >
            <Link
              href={`/decks/${d.id}`}
              className="group flex items-center justify-between rounded-xl border border-border bg-background p-5 shadow-sm hover:shadow-md hover:border-foreground/20 transition-all"
            >
              <div className="flex items-center gap-5">
                <Seal
                  text={HANZI_NUMERALS[d.hsk] ?? String(d.hsk)}
                  size={52}
                  className={`shrink-0 ${SEAL_TINTS[d.hsk - 1] ?? SEAL_TINTS[0]} group-hover:rotate-[-4deg] transition-transform`}
                />
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-semibold tracking-tight">
                      {d.title}
                    </h3>
                    <span className="font-hanzi text-sm text-muted-foreground">
                      {d.chineseTitle}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{d.blurb}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs text-muted-foreground tabular-nums">
                  {d.words.length} 字
                </span>
                <span className="text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all">
                  →
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
