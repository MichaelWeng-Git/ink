"use client";

import Link from "next/link";

/**
 * Compact "play with others" row on /today. Two slim cards side-by-side —
 * Daily Challenge (single-player vs the clock) and Multiplayer Room (with
 * friends / classmates). Replaces the big MultiplayerEntry that used to
 * dominate the top of the page; now lives below the path as an offer, not
 * a demand.
 */
export default function TodayPlayRow() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <PlayTile
        href="/challenge"
        hanzi="挑"
        title="Daily Challenge"
        sub="60 秒 · solo"
        body="One round against the clock. New question type every day."
        tint="cinnabar"
      />
      <PlayTile
        href="/practice"
        hanzi="多"
        title="With friends"
        sub="Host or join · 多人"
        body="Open a room with a 6-digit code. Up to 30 race the same round."
        tint="jade"
      />
    </div>
  );
}

type Tint = "cinnabar" | "jade";

const TINTS: Record<
  Tint,
  { soft: string; deep: string; solid: string; ring: string }
> = {
  cinnabar: {
    soft: "var(--cinnabar-soft)",
    deep: "var(--cinnabar-deep)",
    solid: "var(--cinnabar)",
    ring: "var(--cinnabar)",
  },
  jade: {
    soft: "var(--jade-soft)",
    deep: "var(--jade-deep)",
    solid: "var(--jade)",
    ring: "var(--jade)",
  },
};

function PlayTile({
  href,
  hanzi,
  title,
  sub,
  body,
  tint,
}: {
  href: string;
  hanzi: string;
  title: string;
  sub: string;
  body: string;
  tint: Tint;
}) {
  const t = TINTS[tint];
  return (
    <Link
      href={href}
      className="card-float group relative block rounded-2xl px-4 py-4 transition-shadow"
      style={{ background: t.soft }}
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden
          className="grid place-items-center w-11 h-11 rounded-xl font-hanzi text-xl shrink-0"
          style={{
            background: t.solid,
            color: "white",
            fontWeight: 700,
            boxShadow: `0 5px 9px -3px ${t.deep}, inset 0 1px 0 rgba(255,255,255,0.25)`,
          }}
        >
          {hanzi}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className="text-[10px] uppercase tracking-[0.22em] font-bold mb-0.5"
            style={{ color: t.deep }}
          >
            {sub}
          </div>
          <div className="text-base font-extrabold tracking-tight leading-tight mb-1">
            {title}
          </div>
          <p className="text-xs text-foreground/70 leading-snug">{body}</p>
        </div>
        <span
          aria-hidden
          className="shrink-0 text-base group-hover:translate-x-1 transition-transform"
          style={{ color: t.deep }}
        >
          →
        </span>
      </div>
    </Link>
  );
}
