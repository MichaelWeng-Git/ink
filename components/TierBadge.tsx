"use client";

import {
  POINTS_PER_SUB,
  SUB_TIER_LABELS,
  TIERS,
  TOP_TIER_IDX,
  type Rank,
} from "@/lib/duel-tier";

type Size = "sm" | "md" | "lg";

const SIZES: Record<Size, { seal: number; font: number; ring: number; gap: number }> = {
  sm: { seal: 32, font: 16, ring: 2, gap: 6 },
  md: { seal: 56, font: 26, ring: 3, gap: 10 },
  lg: { seal: 88, font: 42, ring: 4, gap: 14 },
};

export default function TierBadge({
  rank,
  size = "md",
  showPoints = false,
  showLabel = true,
}: {
  rank: Rank;
  size?: Size;
  showPoints?: boolean;
  showLabel?: boolean;
}) {
  const t = TIERS[rank.tierIdx];
  const s = SIZES[size];
  const sub =
    rank.tierIdx === TOP_TIER_IDX ? null : SUB_TIER_LABELS[rank.subIdx];

  return (
    <div className="inline-flex items-center" style={{ gap: s.gap }}>
      {/* Seal */}
      <div
        className="relative grid place-items-center font-hanzi rounded-2xl shrink-0"
        style={{
          width: s.seal,
          height: s.seal,
          background: t.bg,
          color: t.ink,
          fontSize: s.font,
          fontWeight: 700,
          boxShadow: `0 ${s.ring}px 0 ${t.ring}`,
          border: rank.tierIdx === TOP_TIER_IDX ? `2px solid ${t.ink}` : "none",
        }}
        aria-hidden
      >
        {t.seal}
        {sub && size !== "sm" && (
          <div
            className="absolute -bottom-1 -right-1 grid place-items-center rounded-full font-bold tabular-nums"
            style={{
              width: s.seal * 0.42,
              height: s.seal * 0.42,
              background: "var(--background)",
              color: t.ring,
              fontSize: s.font * 0.42,
              border: `2px solid ${t.ring}`,
            }}
          >
            {sub}
          </div>
        )}
      </div>

      {showLabel && (
        <div className="min-w-0">
          <div
            className="font-extrabold tracking-tight leading-none"
            style={{ fontSize: size === "lg" ? 24 : size === "md" ? 16 : 13 }}
          >
            {t.zh}
            {sub ? ` ${sub}` : ""}
          </div>
          <div
            className="text-muted-foreground uppercase tracking-[0.2em] font-semibold mt-1"
            style={{ fontSize: size === "lg" ? 11 : 9 }}
          >
            {t.en}
            {sub ? ` ${sub}` : ""}
          </div>
          {showPoints && rank.tierIdx !== TOP_TIER_IDX && (
            <div className="mt-2" style={{ width: size === "lg" ? 160 : 110 }}>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full transition-all duration-700 ease-out"
                  style={{
                    width: `${(rank.points / POINTS_PER_SUB) * 100}%`,
                    background: t.bg,
                  }}
                />
              </div>
              <div
                className="text-muted-foreground tabular-nums mt-1"
                style={{ fontSize: 10 }}
              >
                {rank.points} / {POINTS_PER_SUB} LP
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
