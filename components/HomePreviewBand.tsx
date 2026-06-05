import Link from "next/link";

// A calm, horizontally-scrolling preview of what learners will actually do
// inside Ink. Four cards, four surfaces — read, study, talk, write.
// Real content pulled from existing libraries, not mock copy.

type Tint = "cinnabar" | "jade" | "sky" | "plum";

const TINT: Record<
  Tint,
  { soft: string; deep: string; ink: string; ring: string }
> = {
  cinnabar: {
    soft: "bg-cinnabar-soft/35",
    deep: "text-cinnabar-deep",
    ink: "text-cinnabar-deep",
    ring: "ring-cinnabar/30",
  },
  jade: {
    soft: "bg-jade-soft/35",
    deep: "text-jade-deep",
    ink: "text-jade-deep",
    ring: "ring-jade/30",
  },
  sky: {
    soft: "bg-sky-soft/35",
    deep: "text-sky-deep",
    ink: "text-sky-deep",
    ring: "ring-sky/30",
  },
  plum: {
    soft: "bg-plum-soft/35",
    deep: "text-plum",
    ink: "text-plum",
    ring: "ring-plum/30",
  },
};

export default function HomePreviewBand() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
      <header className="mb-12 max-w-2xl">
        <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-4">
          A look inside
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
          Real words, real stories, real talk.
        </h2>
        <p className="text-muted-foreground leading-relaxed text-[17px]">
          No filler. Every card below is a place you&apos;ll actually go on
          day one — tap to peek.
        </p>
      </header>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <WordCard />
        <StoryCard />
        <ScenarioCard />
        <DiaryCard />
      </ol>
    </section>
  );
}

// ----- 1. Word card (HSK 1, real audio target) -----
function WordCard() {
  const t = TINT.jade;
  return (
    <li
      className={`group relative rounded-3xl border border-border ${t.soft} p-6 flex flex-col`}
    >
      <Label tint="jade">Word</Label>
      <div
        className={`font-hanzi text-[88px] sm:text-[96px] ${t.ink} leading-none my-2`}
        style={{ fontWeight: 600 }}
      >
        茶
      </div>
      <div className="text-sm text-foreground/80 tracking-wide">chá</div>
      <div className="text-sm text-muted-foreground mb-5">tea</div>
      <CardLink href="/today" tint="jade" label="Start with six words →" />
    </li>
  );
}

// ----- 2. Story card (Tortoise & Hare opening) -----
function StoryCard() {
  const t = TINT.sky;
  return (
    <li
      className={`group relative rounded-3xl border border-border ${t.soft} p-6 flex flex-col`}
    >
      <Label tint="sky">Story</Label>
      <div
        className="font-hanzi text-2xl text-foreground/90 leading-[40px] my-2"
        style={{ fontWeight: 500 }}
      >
        兔子跑得很快。
        <br />
        乌龟跑得很慢。
      </div>
      <div className="text-xs text-muted-foreground italic leading-relaxed mb-5">
        The rabbit runs fast. The tortoise, slow.
      </div>
      <CardLink
        href="/stories/tortoise-hare"
        tint="sky"
        label="Read the story →"
      />
    </li>
  );
}

// ----- 3. Scenario card (Restaurant dialogue) -----
function ScenarioCard() {
  const t = TINT.cinnabar;
  return (
    <li
      className={`group relative rounded-3xl border border-border ${t.soft} p-6 flex flex-col`}
    >
      <Label tint="cinnabar">Scenario</Label>
      <div
        className={`font-hanzi text-3xl ${t.ink} my-2 leading-[44px]`}
        style={{ fontWeight: 600 }}
      >
        在饭店
      </div>
      <div className="text-sm text-foreground/80 leading-relaxed">
        Order what you want. Ask the price. Pay. Leave.
      </div>
      <div className="text-xs text-muted-foreground italic mt-1 mb-5">
        Lunchtime, a small noodle shop.
      </div>
      <CardLink
        href="/scenarios/restaurant"
        tint="cinnabar"
        label="Try the dialogue →"
      />
    </li>
  );
}

// ----- 4. Diary card (the new write/diary surface) -----
function DiaryCard() {
  const t = TINT.plum;
  return (
    <li
      className={`group relative rounded-3xl border border-border ${t.soft} p-6 flex flex-col`}
    >
      <Label tint="plum">Diary</Label>
      <div
        className={`font-hanzi text-3xl ${t.ink} my-2 leading-[44px]`}
        style={{ fontWeight: 600 }}
      >
        今天有什么小事？
      </div>
      <div className="text-sm text-foreground/80 leading-relaxed">
        A few sentences. Mò Mò writes back like a friend — small nudges, no
        grade.
      </div>
      <div className="text-xs text-muted-foreground italic mt-1 mb-5">
        Six minutes of you, in Chinese.
      </div>
      <CardLink
        href="/write/diary"
        tint="plum"
        label="Open the page →"
      />
    </li>
  );
}

// ----- Bits -----
function Label({ children, tint }: { children: React.ReactNode; tint: Tint }) {
  const t = TINT[tint];
  return (
    <div
      className={`text-[10px] uppercase tracking-[0.22em] ${t.deep} font-bold mb-1`}
    >
      {children}
    </div>
  );
}

function CardLink({
  href,
  label,
  tint,
}: {
  href: string;
  label: string;
  tint: Tint;
}) {
  const t = TINT[tint];
  return (
    <Link
      href={href}
      className={`mt-auto inline-flex items-center text-[13px] font-extrabold ${t.deep} underline underline-offset-4 decoration-2 self-start`}
    >
      {label}
    </Link>
  );
}
