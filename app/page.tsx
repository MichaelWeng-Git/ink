import Link from "next/link";
import { BrushStroke } from "@/components/InkMotifs";
import InkBuddy from "@/components/InkBuddy";
import HomeRedirector from "@/components/HomeRedirector";
import HomePreviewBand from "@/components/HomePreviewBand";
import MarketingHero from "@/components/MarketingHero";

export const metadata = {
  title: "Ink — Learn Chinese, the patient way.",
  description:
    "Three seconds from now, you can say hello in Chinese. The calm way to learn Mandarin — no streaks, no leaderboards, no owl.",
};

export default function MarketingHome() {
  return (
    <>
      {/* If already onboarded, push to /today instead of showing marketing */}
      <HomeRedirector />

      {/* ===== Marketing top nav ===== */}
      <nav className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 group"
            aria-label="Ink home"
          >
            <span
              aria-hidden
              className="grid place-items-center w-9 h-9 rounded-full bg-foreground text-background font-hanzi text-base"
              style={{ fontWeight: 700 }}
            >
              墨
            </span>
            <span className="font-extrabold tracking-tight text-base">Ink</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center h-9 px-4 rounded-full text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/today"
              className="inline-flex items-center justify-center h-9 px-4 sm:px-5 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 active:scale-[0.97] transition-all"
            >
              Start free →
            </Link>
          </div>
        </div>
      </nav>

      {/*
        One consistent rhythm everywhere:
        - Outer container: max-w-6xl px-6 on every section
        - Vertical: py-24 sm:py-32 (Hero is slightly bigger)
        - Header骨架: small label → big heading → subhead, all left-aligned
        - Inner content widths use max-w-{xl|2xl|3xl|md} but ALWAYS sit
          inside the same 6xl outer, so the left edge never jumps.
      */}
      <div className="space-y-0">
        {/* ===== HERO — full-bleed dark Stripe/Apple-style spread =====
            Replaces the previous two-column cream layout (which read as
            "demo widget glued onto a sales page"). Lives in its own
            component so it's easy to tune in isolation. */}
        <MarketingHero />

        {/* ===== BUDDY INTRO ===== */}
        <section className="mx-auto max-w-6xl px-6 py-24 sm:py-32 grid md:grid-cols-12 gap-12 md:gap-16 items-center">
          <div className="md:col-span-7 order-2 md:order-1">
            <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-4">
              Your companion
            </div>
            <h2 className="text-3xl sm:text-[44px] font-extrabold tracking-tight leading-[1.1] mb-5">
              Hi, I&apos;m{" "}
              <span className="font-hanzi text-plum" style={{ fontWeight: 700 }}>
                墨墨
              </span>
              .
              <br />
              I&apos;ll wait with you.
            </h2>
            <p className="text-muted-foreground leading-relaxed max-w-lg mb-7 text-[17px]">
              Mò Mò is a quiet ink dot. No nagging, no &ldquo;you broke your
              streak.&rdquo; Just here, every day, ready when you are.
            </p>
            <div className="border-l-[3px] border-plum pl-4 py-1 w-fit">
              <div
                className="font-hanzi text-2xl sm:text-3xl text-foreground"
                style={{ fontWeight: 500 }}
              >
                慢，就是快。
              </div>
              <div className="text-xs text-muted-foreground tracking-wide mt-1">
                Slow is fast.
              </div>
            </div>
          </div>
          <div className="md:col-span-5 order-1 md:order-2 flex justify-center">
            <div
              className="relative w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] rounded-full flex items-center justify-center"
              style={{
                background:
                  "radial-gradient(circle at 50% 45%, var(--plum-soft) 0%, transparent 72%)",
              }}
            >
              <InkBuddy size={200} mood="wave" tint="var(--plum)" />
            </div>
          </div>
        </section>

        {/* ===== PREVIEW BAND ===== */}
        <HomePreviewBand />

        {/* ===== HOW ===== */}
        <section id="how" className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <header className="mb-12 max-w-2xl">
            <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-4">
              How it works
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              Six words a day. Six minutes.
            </h2>
            <p className="text-muted-foreground leading-relaxed text-[17px]">
              That&apos;s the whole loop. The rest is patience.
            </p>
          </header>

          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Beat
              hanzi="听"
              title="Hear it."
              body="A real voice — not a robot — speaks every word."
              tint="cinnabar"
            />
            <Beat
              hanzi="写"
              title="Trace it."
              body="Stroke order animates, then you draw it. Real-time feedback."
              tint="jade"
            />
            <Beat
              hanzi="忆"
              title="Sleep on it."
              body="Spaced repetition surfaces tomorrow what you'd forget today."
              tint="sky"
            />
          </ol>
        </section>

        {/* ===== ANTI-PITCH ===== */}
        <section className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <div className="max-w-3xl">
            <BrushStroke
              className="text-plum/40 mb-6"
              width={84}
              height={10}
            />
            <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-4">
              What you won&apos;t find
            </div>
            <h2 className="text-3xl sm:text-[44px] font-extrabold tracking-tight mb-6 leading-[1.08]">
              No streaks. No leaderboards
              <br />
              for the wrong things. No owl.
            </h2>
            <p className="text-muted-foreground leading-relaxed max-w-xl text-[17px]">
              Ink is for the kind of learner who shows up because they want to,
              not because an icon turned red. We measure progress in words you
              actually remember, not days you opened the app.
            </p>
          </div>
        </section>

        {/* ===== CTA ===== */}
        <section className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <div className="text-center max-w-md mx-auto">
            <InkBuddy
              size={72}
              mood="happy"
              tint="var(--plum)"
              className="mb-5"
            />
            <h3 className="text-3xl sm:text-[40px] font-extrabold tracking-tight mb-3 leading-[1.1]">
              Ready when you are.
            </h3>
            <p className="text-muted-foreground text-base sm:text-lg mb-7 leading-relaxed">
              <span className="font-hanzi text-foreground/90">墨墨</span> is
              already here. Pick a pace, and we begin.
            </p>
            <Link
              href="/today"
              className="glass-pill-filled inline-flex items-center justify-center gap-2 h-12 px-8 rounded-full text-[15px] font-bold"
            >
              Begin →
            </Link>
            <div className="mt-4 text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-semibold">
              No signup · No streak · No owl
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

type Tint = "cinnabar" | "jade" | "sky";
const TINTS: Record<Tint, { bg: string; hanzi: string }> = {
  cinnabar: { bg: "bg-cinnabar-soft/35", hanzi: "text-cinnabar-deep" },
  jade:     { bg: "bg-jade-soft/35",     hanzi: "text-jade-deep" },
  sky:      { bg: "bg-sky-soft/35",      hanzi: "text-sky-deep" },
};

function Beat({
  hanzi,
  title,
  body,
  tint,
}: {
  hanzi: string;
  title: string;
  body: string;
  tint: Tint;
}) {
  const t = TINTS[tint];
  return (
    <li className={`rounded-3xl border border-border ${t.bg} p-7`}>
      <div
        className={`font-hanzi text-5xl ${t.hanzi} mb-4 leading-none`}
        style={{ fontWeight: 600 }}
      >
        {hanzi}
      </div>
      <h3 className="text-xl font-extrabold tracking-tight mb-2">{title}</h3>
      <p className="text-sm text-foreground/70 leading-relaxed">{body}</p>
    </li>
  );
}
