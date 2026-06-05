"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import TierFrame from "@/components/TierFrame";
import { progressInTier, tierFor, TIERS } from "@/lib/tier";
import { readDuel, type DuelState } from "@/lib/duel-tier";

/**
 * "Battle frame" card on /profile. Shows your current 段位 (from duel ladder),
 * sub-tier (III/II/I), LP, and progress within the tier. Wins/losses for
 * context. Tapping goes to the duel page so you can climb.
 */
export default function TierCard() {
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
    return <section className="card-float rounded-3xl bg-surface h-[148px]" />;
  }

  const rank = duel.rank;
  const tier = tierFor(rank.tierIdx);
  const { pct, toNext, subLabel, pointsInSub } = progressInTier(rank);
  const tierIdx = rank.tierIdx;
  const nextTier = TIERS[tierIdx + 1];

  return (
    <Link
      href="/duel"
      className="card-float rounded-3xl bg-surface px-4 py-5 block hover:border-foreground/30 transition-colors group"
    >
      <div className="flex items-center gap-4">
        <TierFrame tier={tier} size={88}>
          <InkBuddy size={56} mood="idle" tint={tier.color} />
        </TierFrame>

        <div className="min-w-0 flex-1">
          <div
            className="text-[10px] uppercase tracking-[0.22em] font-bold mb-1"
            style={{ color: tier.color }}
          >
            {tier.zhName} · {tier.name}
            {subLabel && <span className="ml-1.5">{subLabel}</span>}
          </div>
          <div className="text-2xl font-extrabold tabular-nums leading-none mb-1.5">
            {toNext === null ? "顶级" : `${pointsInSub} LP`}
            {toNext === null ? null : (
              <span className="text-xs text-muted-foreground ml-1.5 font-bold">
                / 100
              </span>
            )}
          </div>
          <div className="text-[11px] text-muted-foreground tabular-nums">
            {duel.wins}胜 {duel.losses}负
            {toNext !== null && nextTier && (
              <>
                {" · "}还差 {toNext} 升 {nextTier.zhName}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Progress bar across the whole tier (sub + points) */}
      {toNext !== null ? (
        <div className="mt-4">
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{
                width: `${Math.round(pct * 100)}%`,
                background: tier.color,
              }}
            />
          </div>
        </div>
      ) : (
        <div className="mt-3 text-[10px] uppercase tracking-[0.22em] text-apricot-deep font-bold">
          ★ Top tier · 顶级
        </div>
      )}
    </Link>
  );
}
