import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { decks } from "@/lib/hsk-decks";
import { Seal } from "@/components/InkMotifs";

// HANZI_NUMERALS_FULL (declared below) replaces the older 1-6 lookup.

// Extended to 9 entries so HSK 7-9 don't fall back to cinnabar (all
// reds = boring). Reuses the existing palette tokens, no new colours.
const SEAL_TINTS = [
  "text-cinnabar-deep",
  "text-jade-deep",
  "text-sky-deep",
  "text-plum",
  "text-apricot-deep",
  "text-cinnabar-deep",
  "text-jade-deep",
  "text-sky-deep",
  "text-plum",
];

const HANZI_NUMERALS_FULL: Record<number, string> = {
  1: "一",
  2: "二",
  3: "三",
  4: "四",
  5: "五",
  6: "六",
  7: "七",
  8: "八",
  9: "九",
};

export const metadata = {
  title: "HSK Decks · Ink",
  description: "The full HSK 1–9 word lists, as practice decks.",
};

export default function DecksIndex() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>
      {/* Title only — eyebrow ("HSK") + intro paragraph removed per the
          no-fluff rule. */}
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-8">
        Decks
      </h1>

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
                  text={HANZI_NUMERALS_FULL[d.hsk] ?? String(d.hsk)}
                  size={52}
                  className={`shrink-0 ${SEAL_TINTS[d.hsk - 1] ?? SEAL_TINTS[0]} group-hover:rotate-[-4deg] transition-transform`}
                />
                {/* Title only — Chinese subtitle + gray blurb stripped
                    per the no-fluff rule. */}
                <h3 className="text-base font-extrabold tracking-tight">
                  {d.title}
                </h3>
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
