"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readDuel, tierLabel, TIERS, type DuelState } from "@/lib/duel-tier";

/**
 * Tiny rank indicator for the top bar. Replaces the "Bronze · 白银"
 * tier badge that used to sit under the sidebar avatar (now gone).
 *
 * Shape: a small colored seal (tier color background + 段 character),
 * tooltip shows full rank ("白银 III · 17W 7L"). Click → /duel.
 *
 * Stays out of the way: 28px square, no text label. The whole point of
 * this chip is to be a quiet identity marker, not draw the eye.
 */
export default function RankCrownChip() {
  const [duel, setDuel] = useState<DuelState | null>(null);

  useEffect(() => {
    setDuel(readDuel());
    const refresh = () => setDuel(readDuel());
    window.addEventListener("ink:duel", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:duel", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!duel) {
    // Reserve the space to avoid layout shift, but invisible
    return <div className="w-7 h-7" aria-hidden />;
  }

  const tier = TIERS[duel.rank.tierIdx];
  const label = tierLabel(duel.rank);

  return (
    <Link
      href="/duel"
      title={`${label} · ${duel.wins}W ${duel.losses}L`}
      aria-label={`Current rank ${label}`}
      className="hidden md:grid place-items-center w-7 h-7 rounded-md shrink-0 font-hanzi text-[12px] leading-none transition-transform hover:scale-110"
      style={{
        background: tier.bg,
        color: tier.ink,
        fontWeight: 700,
        boxShadow: `0 1px 0 ${tier.ring}, inset 0 0 0 1px ${tier.ring}`,
      }}
    >
      {tier.seal}
    </Link>
  );
}
