"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  readDuel,
  tierLabel,
  TIERS,
  SUB_TIER_LABELS,
  TOP_TIER_IDX,
  type DuelState,
} from "@/lib/duel-tier";
import { hapticTap } from "@/lib/haptic";

/**
 * Framed rank card for /game. Instead of a bare seal chip, this is a
 * bordered box that lists out the rank detail: current tier + sub,
 * LP progress, win/loss record, best rank reached — plus a Play button.
 */
export default function RankCard() {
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
    return (
      <div
        className="rounded-3xl bg-surface h-[150px]"
        style={{ border: "1px solid var(--border)", boxShadow: "0 5px 9px -3px var(--border)" }}
      />
    );
  }

  const rank = duel.rank;
  const tier = TIERS[rank.tierIdx];
  const isTop = rank.tierIdx === TOP_TIER_IDX;
  const sub = isTop ? "" : SUB_TIER_LABELS[rank.subIdx];
  const lp = isTop ? 100 : rank.points;
  const played = duel.wins + duel.losses;
  const winRate = played > 0 ? Math.round((duel.wins / played) * 100) : 0;

  return (
    <div
      className="rounded-3xl bg-surface p-4 sm:p-5"
      style={{ border: "1px solid var(--border)", boxShadow: "0 5px 9px -3px var(--border)" }}
    >
      {/* Header row: seal + tier name */}
      <div className="flex items-center gap-3 mb-4">
        <div
          className="grid place-items-center w-12 h-12 rounded-2xl font-hanzi text-xl shrink-0"
          style={{ background: tier.bg, color: tier.ink, fontWeight: 700, boxShadow: `0 5px 9px -3px ${tier.ring}` }}
        >
          {tier.seal}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-[0.26em] font-extrabold" style={{ color: tier.bg }}>
            Current rank
          </div>
          <div className="text-xl font-extrabold tracking-tight leading-tight">
            {tier.zh} {sub && <span className="text-muted-foreground">{sub}</span>}
            <span className="text-sm text-muted-foreground font-bold ml-2">{tier.en}</span>
          </div>
        </div>
        <Link
          href="/duel"
          onClick={hapticTap}
          className="press shrink-0 inline-flex items-center justify-center h-10 px-4 rounded-full text-white text-xs font-extrabold tracking-tight"
          style={{ background: "var(--cinnabar)", boxShadow: "0 5px 9px -3px var(--cinnabar-deep)" }}
        >
          打一局 →
        </Link>
      </div>

      {/* Listed detail rows */}
      <dl className="space-y-2.5">
        {/* LP progress */}
        <div className="flex items-center gap-3">
          <dt className="text-[11px] uppercase tracking-[0.18em] font-bold text-muted-foreground w-14 shrink-0">LP</dt>
          <dd className="flex-1 flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full transition-all duration-700" style={{ width: `${lp}%`, background: tier.bg }} />
            </div>
            <span className="text-[11px] font-bold tabular-nums text-foreground/70 w-16 text-right">
              {isTop ? "顶级" : `${lp} / 100`}
            </span>
          </dd>
        </div>

        <Row label="战绩" value={played > 0 ? `${duel.wins}W ${duel.losses}L · ${winRate}%` : "还没打过"} />
        <Row label="最高" value={tierLabel(duel.bestRank)} />
      </dl>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3" style={{ borderTop: "1px dashed var(--border)", paddingTop: 10 }}>
      <dt className="text-[11px] uppercase tracking-[0.18em] font-bold text-muted-foreground w-14 shrink-0">
        {label}
      </dt>
      <dd className="text-sm font-bold tabular-nums text-foreground/85">{value}</dd>
    </div>
  );
}
