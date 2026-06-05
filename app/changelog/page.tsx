import BackButton from "@/components/ui/BackButton";
import { BrushStroke } from "@/components/InkMotifs";

export const metadata = {
  title: "Changelog · Ink",
  description: "What's new in Ink. Small, frequent improvements.",
};

type Entry = {
  date: string;
  version: string;
  title: string;
  bullets: string[];
};

const entries: Entry[] = [
  {
    date: "2026-05-06",
    version: "0.7",
    title: "Polish week",
    bullets: [
      "Onboarding flow — three short steps for first-time visitors.",
      "⌘K command palette — search lessons, words, scenarios, jump anywhere.",
      "Marketing page split from app dashboard.",
      "Empty states with personality across review, leaderboard.",
      "Loading skeletons for the leaderboard.",
      "Lucide icons replace hand-rolled SVGs. Consistent throughout.",
    ],
  },
  {
    date: "2026-05-05",
    version: "0.6",
    title: "Today and the paper calendar",
    bullets: [
      "Today's plan dashboard — review queue, next lesson, word of the day, picked reading + scenario.",
      "Paper calendar — fourteen days of practice, dimmed and brightened by activity.",
      "OpenAI TTS with audio caching in Supabase Storage.",
      "Magic-link sign-in with cross-device progress sync.",
    ],
  },
  {
    date: "2026-05-05",
    version: "0.5",
    title: "Grammar & scenarios",
    bullets: [
      "Grammar cards — one point per lesson, with formula and three examples.",
      "Six real-world scenarios: restaurant, taxi, doctor, friend's home, directions, shopping.",
      "Tappable dialogue tokens with pinyin and meaning.",
    ],
  },
  {
    date: "2026-05-05",
    version: "0.4",
    title: "Color and content",
    bullets: [
      "Cinnabar / jade / apricot / sky / plum palette.",
      "Per-grade color identity throughout the curriculum.",
      "Brush stroke and ink-dot decorative motifs.",
      "HSK 3 and HSK 4 decks added.",
      "Grades 4–9 expanded with one new lesson each.",
    ],
  },
  {
    date: "2026-05-05",
    version: "0.3",
    title: "Spaced repetition + handwriting + AI",
    bullets: [
      "SM-2 algorithm replaces the rating-only system.",
      "Today's review page shows due cards.",
      "Lesson quiz at the end of each lesson — four question types.",
      "Handwriting upload + Claude vision scoring + leaderboard.",
      "AI tutor (bring your own Anthropic key).",
    ],
  },
  {
    date: "2026-05-05",
    version: "0.2",
    title: "Foundations",
    bullets: [
      "Stroke order animation with radical highlighting.",
      "Skritter-style handwriting practice tab.",
      "Etymology breakdown for ~30 high-frequency characters.",
      "Voice recognition (Web Speech API).",
      "Hanzi font switcher: Song / Hei / Kai.",
      "Locked progression — pass to advance.",
    ],
  },
  {
    date: "2026-05-05",
    version: "0.1",
    title: "First cards",
    bullets: [
      "Nine-grade curriculum with twenty-three starter lessons.",
      "Tone-colored pinyin.",
      "Browser TTS for every word.",
      "Pinyin chart.",
      "First reading passages.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <article className="mx-auto max-w-2xl px-6 py-16">
      <div className="mb-4">
        <BackButton fallbackHref="/about" label="Back" variant="pill" />
      </div>
      <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
        CHANGELOG
      </div>
      <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-3 leading-tight">
        Small, frequent improvements.
      </h1>
      <BrushStroke className="text-cinnabar/35 mb-10" width={120} height={14} />

      <ol className="space-y-12">
        {entries.map((e) => (
          <li
            key={`${e.date}-${e.version}`}
            className="relative pl-6 sm:pl-8 border-l-2 border-border"
          >
            <span className="absolute -left-[7px] top-2 w-3 h-3 rounded-full bg-cinnabar ring-4 ring-background" />
            <div className="flex items-baseline gap-3 mb-2 flex-wrap">
              <span className="text-[10px] uppercase tracking-[0.18em] text-cinnabar-deep font-bold">v{e.version}</span>
              <time className="text-xs text-muted-foreground tabular-nums">
                {new Date(e.date).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </time>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight mb-3">
              {e.title}
            </h2>
            <ul className="space-y-2 text-sm text-foreground/75 leading-relaxed">
              {e.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="text-cinnabar/60 mt-1.5 shrink-0">·</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </article>
  );
}
