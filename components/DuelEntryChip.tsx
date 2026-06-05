"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readDuel, tierLabel, TIERS, type Rank } from "@/lib/duel-tier";
import TierBadge from "@/components/TierBadge";

export default function DuelEntryChip() {
  const [mounted, setMounted] = useState(false);
  const [rank, setRank] = useState<Rank>({ tierIdx: 0, subIdx: 0, points: 0 });
  const [wins, setWins] = useState(0);

  useEffect(() => {
    setMounted(true);
    const refresh = () => {
      const s = readDuel();
      setRank(s.rank);
      setWins(s.wins);
    };
    refresh();
    window.addEventListener("ink:duel", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:duel", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!mounted) {
    return <div className="h-[68px] rounded-2xl border border-border bg-surface mb-5" />;
  }

  const tier = TIERS[rank.tierIdx];

  return (
    <Link
      href="/lab/duel"
      className="group flex items-center gap-3 rounded-2xl border border-border px-3.5 py-2.5 mb-5 hover:border-foreground/30 transition-colors relative overflow-hidden"
      style={{
        background: `linear-gradient(120deg, ${tier.bg} 0%, var(--surface) 75%)`,
      }}
    >
      {/* subtle diagonal sheen */}
      <span
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "repeating-linear-gradient(45deg, transparent 0 14px, rgba(255,255,255,0.06) 14px 28px)",
        }}
      />

      <div className="relative">
        <TierBadge rank={rank} size="sm" showLabel={false} />
      </div>

      <div className="min-w-0 flex-1 relative">
        <div
          className="text-[10px] uppercase tracking-[0.22em] font-bold mb-0.5"
          style={{ color: tier.ring }}
        >
          Duel
        </div>
        <div className="text-sm font-extrabold tracking-tight truncate">
          {tierLabel(rank)}
          <span className="text-muted-foreground font-semibold ml-2 text-xs">
            · {wins} 胜
          </span>
        </div>
      </div>

      <span className="relative inline-flex items-center justify-center h-8 px-3 rounded-full bg-foreground text-background text-[11px] font-bold shrink-0 group-hover:scale-[1.03] transition-transform">
        开打 →
      </span>
    </Link>
  );
}
