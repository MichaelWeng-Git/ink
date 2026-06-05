"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  POINTS_PER_SUB,
  readDuel,
  SUB_TIER_LABELS,
  SUBS_PER_TIER,
  TIERS,
  TOP_TIER_IDX,
  type DuelState,
} from "@/lib/duel-tier";

/**
 * Slim "you are here" band that sits above the Game grid. Shows the user's
 * current 段位 + LP + win/loss, all in one tight horizontal row. Clicking
 * jumps to the duel page where the rank actually moves.
 */
export default function GameRankStrip() {
  const [mounted, setMounted] = useState(false);
  const [duel, setDuel] = useState<DuelState | null>(null);

  useEffect(() => {
    setMounted(true);
    const refresh = () => setDuel(readDuel());
    refresh();
    window.addEventListener("ink:duel", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:duel", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!mounted || !duel) {
    return <div className="h-[68px] rounded-2xl bg-surface card-float" />;
  }

  const rank = duel.rank;
  const tier = TIERS[rank.tierIdx];
  const isTop = rank.tierIdx === TOP_TIER_IDX;
  const subLabel = isTop ? "" : SUB_TIER_LABELS[rank.subIdx];

  const stepsTotal = SUBS_PER_TIER * POINTS_PER_SUB;
  const stepsDone = isTop
    ? stepsTotal
    : rank.subIdx * POINTS_PER_SUB + rank.points;
  const pct = (stepsDone / stepsTotal) * 100;

  // The whole strip used to be a single <Link href="/duel"> — which
  // meant tapping anywhere on the rank info silently started a match.
  // That's a "info chip masquerading as a button" trap. Now: card is a
  // non-clickable info surface, with an explicit "打一局 →" button on
  // the right that's the only thing that actually fires the duel.
  return (
    <div
      className="card-float flex items-center gap-4 rounded-2xl bg-surface px-4 py-3"
    >
      {/* Tier seal */}
      <div
        className="grid place-items-center w-12 h-12 rounded-xl font-hanzi text-xl shrink-0"
        style={{
          background: tier.bg,
          color: "white",
          fontWeight: 700,
          boxShadow: "0 5px 9px -3px color-mix(in oklab, black 22%, transparent)",
        }}
      >
        {tier.seal}
      </div>

      {/* Name + sub-tier */}
      <div className="min-w-0 flex-1">
        <div
          className="text-[10px] uppercase tracking-[0.22em] font-bold"
          style={{ color: tier.bg }}
        >
          Current rank
        </div>
        <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
          <span className="text-lg font-extrabold tracking-tight">
            {tier.zh}{" "}
            {subLabel && (
              <span className="text-muted-foreground font-bold">{subLabel}</span>
            )}
          </span>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            · {duel.wins}胜 {duel.losses}负
          </span>
        </div>
        {/* LP progress moved here so it shows on mobile too */}
        <div className="mt-1.5 flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden max-w-[160px]">
            <div
              className="h-full transition-all duration-700"
              style={{ width: `${pct}%`, background: tier.bg }}
            />
          </div>
          <div className="text-[10px] font-bold tabular-nums text-muted-foreground">
            {isTop ? "顶级" : `${rank.points} / 100 LP`}
          </div>
        </div>
      </div>

      {/* The ONE thing on this card that actually starts a match */}
      <Link
        href="/duel"
        className="press shrink-0 inline-flex items-center justify-center h-10 px-4 rounded-full text-white text-xs font-extrabold tracking-tight"
        style={{
          background: "var(--cinnabar)",
          boxShadow: "0 5px 9px -3px var(--cinnabar-deep)",
        }}
      >
        打一局 →
      </Link>
    </div>
  );
}
