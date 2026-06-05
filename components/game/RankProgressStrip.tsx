"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  readDuel,
  TIERS,
  SUB_TIER_LABELS,
  POINTS_PER_SUB,
  TOP_TIER_IDX,
} from "@/lib/duel-tier";

/**
 * Compact rank-progress strip. Sits on /game between PlayHero and the
 * 2×2 game grid. Per user spec:
 *   left = current tier seal (Bronze / Silver / Gold / Jade / Cinnabar / Ink)
 *   right = a progress bar to the next sub-tier
 *
 * Same height as the Lens card on /today so the page visually rhymes.
 * Tap → /profile/medals for the full tier ladder.
 */
export default function RankProgressStrip() {
  const [rank, setRank] = useState(() => readDuel().rank);

  useEffect(() => {
    const refresh = () => setRank(readDuel().rank);
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("ink:duel", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("ink:duel", refresh);
    };
  }, []);

  const tier = TIERS[rank.tierIdx];
  const isTop = rank.tierIdx === TOP_TIER_IDX;
  const sub = isTop ? "—" : SUB_TIER_LABELS[rank.subIdx];
  const pct = Math.min(
    100,
    Math.max(0, (rank.points / POINTS_PER_SUB) * 100),
  );

  // Next-tier label, for the bar's right cap.
  const nextLabel = (() => {
    if (isTop) return "Top";
    if (rank.subIdx < TIERS.length - 1 && rank.subIdx + 1 < 3) {
      return `${tier.en} ${SUB_TIER_LABELS[rank.subIdx + 1]}`;
    }
    // Bumping to the next tier
    const next = TIERS[rank.tierIdx + 1];
    return next ? `${next.en} III` : "Top";
  })();

  return (
    <Link
      href="/profile/medals"
      aria-label="Open tier ladder"
      className="press flex items-center gap-3 mb-3 px-3 py-2.5 rounded-2xl"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
      }}
    >
      {/* Tier seal — same shape language as the brand seals in /game */}
      <span
        aria-hidden
        className="grid place-items-center shrink-0 rounded-2xl text-white font-hanzi"
        style={{
          width: 44,
          height: 44,
          background: tier.bg,
          color: tier.ink,
          border: `2px solid ${tier.ring}`,
          fontWeight: 700,
          fontSize: 22,
          boxShadow: `0 4px 10px -4px ${tier.ring}`,
        }}
      >
        {tier.seal}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-sm font-extrabold tracking-tight truncate">
            {tier.en} {sub !== "—" ? sub : ""}
          </span>
          <span className="text-[10px] tabular-nums text-muted-foreground ml-auto shrink-0">
            {isTop ? "Max" : `${rank.points} / ${POINTS_PER_SUB}`}
          </span>
        </div>
        {/* Progress bar */}
        <div
          className="relative h-2 rounded-full overflow-hidden"
          style={{ background: "var(--muted)" }}
        >
          <div
            className="absolute inset-y-0 left-0 transition-all duration-500 ease-out"
            style={{
              width: isTop ? "100%" : `${pct}%`,
              background: tier.bg,
              borderRadius: 999,
            }}
          />
        </div>
        {/* Next tier hint */}
        <div className="text-[10px] text-muted-foreground mt-1 truncate">
          {isTop ? "🏆 Top of the ladder" : `Next: ${nextLabel}`}
        </div>
      </div>

      <span aria-hidden className="text-muted-foreground/60 text-sm shrink-0">
        →
      </span>
    </Link>
  );
}
