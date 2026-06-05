"use client";

import { useEffect, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import TierFrame from "@/components/TierFrame";
import { readDuel, type Rank } from "@/lib/duel-tier";
import { tierFor } from "@/lib/tier";

/**
 * Tiny tier badge that sits under the Ink logo in the SideNav. Shows your
 * framed buddy + 段位 — your "battle frame" identity from the duel ladder.
 */
export default function SideNavTierBadge() {
  const [mounted, setMounted] = useState(false);
  const [rank, setRank] = useState<Rank>({ tierIdx: 0, subIdx: 0, points: 0 });

  useEffect(() => {
    setMounted(true);
    const refresh = () => setRank(readDuel().rank);
    refresh();
    window.addEventListener("ink:duel", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:duel", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const tier = tierFor(mounted ? rank.tierIdx : 0);

  return (
    <div className="flex items-center gap-2.5">
      <TierFrame tier={tier} size={48}>
        <InkBuddy size={28} mood="idle" tint={tier.color} />
      </TierFrame>
      <div className="min-w-0">
        <div
          className="text-[9px] uppercase tracking-[0.22em] font-bold leading-none"
          style={{ color: tier.color }}
        >
          {tier.zhName}
        </div>
        <div className="text-xs font-extrabold leading-tight mt-0.5">
          {tier.name}
        </div>
      </div>
    </div>
  );
}
