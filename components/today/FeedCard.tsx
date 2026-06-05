"use client";

import Link from "next/link";

/**
 * Single row inside the unified TodayFeed list. Designed to be stacked
 * inside one rounded container with dividers between rows — NOT as a
 * stand-alone card with its own shadow. That grouped-list pattern (iOS
 * Settings, Apple Music sections) reads way calmer than 5 separate cards
 * floating apart from each other.
 *
 * Anatomy (one line tall):
 *   [icon] [kicker · title]                           [badge] →
 *
 * Optional `sub` line tucked under the title for context (e.g. "Resets in 4h").
 */
export type FeedCardTint = "breeze" | "cinnabar" | "apricot" | "plum" | "jade" | "rose";

const TINTS: Record<
  FeedCardTint,
  { iconBg: string; iconShadow: string; kicker: string }
> = {
  breeze:   { iconBg: "var(--breeze)",   iconShadow: "var(--breeze-deep)",   kicker: "var(--breeze-deep)" },
  cinnabar: { iconBg: "var(--cinnabar)", iconShadow: "var(--cinnabar-deep)", kicker: "var(--cinnabar-deep)" },
  apricot:  { iconBg: "var(--apricot)",  iconShadow: "var(--apricot-deep)",  kicker: "var(--apricot-deep)" },
  plum:     { iconBg: "var(--plum)",     iconShadow: "var(--plum-deep)",     kicker: "var(--plum-deep)" },
  jade:     { iconBg: "var(--jade)",     iconShadow: "var(--jade-deep)",     kicker: "var(--jade-deep)" },
  rose:     { iconBg: "var(--rose)",     iconShadow: "var(--rose-deep)",     kicker: "var(--rose-deep)" },
};

export type FeedCardProps = {
  href: string;
  icon: string;
  tint: FeedCardTint;
  kicker: string;
  title: string;
  sub?: string;
  badge?: string | number;
};

export default function FeedCard({
  href,
  icon,
  tint,
  // kicker is kept on the type for back-compat but no longer rendered —
  // the colored icon tile is enough to identify what kind of row this is.
  kicker: _kicker,
  title,
  sub,
  badge,
}: FeedCardProps) {
  const t = TINTS[tint];
  return (
    <Link
      href={href}
      className="group flex items-center gap-3.5 px-4 py-4 sm:px-5 sm:py-4 hover:bg-muted/40 transition-colors"
    >
      {/* Icon tile — bigger (44px), slight bottom-bar shadow */}
      <div
        aria-hidden
        className="grid place-items-center w-11 h-11 rounded-xl font-hanzi text-lg leading-none shrink-0 select-none"
        style={{
          background: t.iconBg,
          color: "white",
          fontWeight: 700,
          boxShadow: `0 4px 6px -2px ${t.iconShadow}`,
        }}
      >
        {icon}
      </div>

      {/* Title block — title on top, optional sub one line below. No kicker. */}
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-extrabold tracking-tight truncate leading-tight">
          {title}
        </div>
        {sub && (
          <div className="text-xs text-muted-foreground truncate mt-1">
            {sub}
          </div>
        )}
      </div>

      <div className="shrink-0 flex items-center gap-2.5">
        {badge !== undefined && (
          <span
            className="inline-flex items-center justify-center min-w-[26px] h-6 px-2 rounded-full text-[11px] font-extrabold tabular-nums"
            style={{
              background: t.iconBg,
              color: "white",
            }}
          >
            {badge}
          </span>
        )}
        <span
          aria-hidden
          className="text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all text-base"
        >
          →
        </span>
      </div>
    </Link>
  );
}

/**
 * Wrapper that groups FeedCard rows into one rounded container with
 * dividers between them — the part that makes the page read as "one
 * unified list" instead of "5 floating cards."
 */
export function FeedGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="card-float rounded-3xl bg-surface overflow-hidden divide-y divide-border/60">
      {children}
    </div>
  );
}
