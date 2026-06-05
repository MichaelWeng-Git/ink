import Link from "next/link";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Write · Ink",
  description:
    "Stroke basics, character traces, and free writing scored by camera.",
};

const TINT: Record<Tint, { bg: string; ink: string; ring: string }> = {
  cinnabar: { bg: "bg-cinnabar-soft/55", ink: "text-cinnabar-deep", ring: "ring-cinnabar/30" },
  jade:     { bg: "bg-jade-soft/55",     ink: "text-jade-deep",     ring: "ring-jade/30" },
  sky:      { bg: "bg-sky-soft/55",      ink: "text-sky-deep",      ring: "ring-sky/30" },
  plum:     { bg: "bg-plum-soft/55",     ink: "text-plum",          ring: "ring-plum/30" },
};
type Tint = "cinnabar" | "jade" | "sky" | "plum";

export default function WriteSection() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10 sm:py-14 fade-up space-y-10">
      <BackButton fallbackHref="/today" label="Back" variant="pill" />
      <header>
        <div className="text-[11px] uppercase tracking-[0.22em] text-plum font-bold mb-2">
          Writing
        </div>
        <h1 className="text-3xl sm:text-[40px] font-extrabold tracking-tight leading-tight mb-3">
          From stroke to character.
        </h1>
        <p className="text-muted-foreground leading-relaxed max-w-2xl">
          Three rooms — the basics of how a stroke moves, guided traces of
          single characters, and free writing where you put pen to paper and
          our judge scores the photo.
        </p>
      </header>

      <section>
        <SectionHead label="Path" sub="From the first stroke to free writing" />
        <ol className="grid sm:grid-cols-3 gap-3">
          <Step
            n={1}
            tint="sky"
            hanzi="一"
            title="Stroke basics"
            body="The 8 fundamentals — héng, shù, piě, nà, and friends."
            href="/write/practice?char=一"
            status="Start here"
          />
          <Step
            n={2}
            tint="jade"
            hanzi="字"
            title="Trace single characters"
            body="Stroke order animates, then you draw. Real-time feedback."
            href="/write/practice"
            status="Available"
          />
          <Step
            n={3}
            tint="plum"
            hanzi="拍"
            title="Pen, paper, photo"
            body="Write on real paper. Snap a photo. Get scored by our calligraphy judge."
            href="/write/practice"
            status="Open"
          />
        </ol>
      </section>

      <section>
        <SectionHead label="Tools" sub="" />
        <div className="grid sm:grid-cols-2 gap-3">
          <Link
            href="/write/practice"
            className="group rounded-2xl border border-border bg-plum-soft/30 p-5 hover:border-foreground/30 transition-colors"
          >
            <div className="font-hanzi text-4xl text-plum mb-3 leading-none" style={{ fontWeight: 600 }}>
              拍
            </div>
            <h3 className="text-base font-extrabold tracking-tight mb-1">
              Free write &rarr;
            </h3>
            <p className="text-sm text-foreground/70 leading-snug">
              Pick a character, write it on paper, photo gets scored on
              recognition, balance, and strokes.
            </p>
          </Link>
          <Link
            href="/write/diary"
            className="group rounded-2xl border border-border bg-jade-soft/40 p-5 hover:border-foreground/30 transition-colors"
          >
            <div className="font-hanzi text-4xl text-jade-deep mb-3 leading-none" style={{ fontWeight: 600 }}>
              记
            </div>
            <h3 className="text-base font-extrabold tracking-tight mb-1">
              Diary &rarr;
            </h3>
            <p className="text-sm text-foreground/70 leading-snug">
              A few sentences a day. Mò Mò writes back like a friend — gentle
              nudges, never a grade.
            </p>
          </Link>
          <Link
            href="/leaderboard"
            className="group rounded-2xl border border-border bg-apricot-soft/30 p-5 hover:border-foreground/30 transition-colors"
          >
            <div className="font-hanzi text-4xl text-apricot-deep mb-3 leading-none" style={{ fontWeight: 600 }}>
              榜
            </div>
            <h3 className="text-base font-extrabold tracking-tight mb-1">
              Leaderboard &rarr;
            </h3>
            <p className="text-sm text-foreground/70 leading-snug">
              See the best handwriting submissions, today.
            </p>
          </Link>
        </div>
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
      {sub && <div className="text-sm text-muted-foreground">{sub}</div>}
    </div>
  );
}

function Step({
  n,
  tint,
  hanzi,
  title,
  body,
  href,
  status,
}: {
  n: number;
  tint: Tint;
  hanzi: string;
  title: string;
  body: string;
  href: string;
  status: string;
}) {
  const t = TINT[tint];
  return (
    <li className={`rounded-2xl border border-border ${t.bg} p-5 relative`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-bold tabular-nums">
          Step {n}
        </span>
        <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold">
          {status}
        </span>
      </div>
      <div className={`font-hanzi text-5xl ${t.ink} mb-3 leading-none`} style={{ fontWeight: 600 }}>
        {hanzi}
      </div>
      <h3 className="text-base font-extrabold tracking-tight mb-1">{title}</h3>
      <p className="text-sm text-foreground/70 leading-snug mb-4">{body}</p>
      <Link
        href={href}
        className="inline-flex items-center text-sm font-extrabold underline underline-offset-4 decoration-2"
      >
        Open →
      </Link>
    </li>
  );
}
