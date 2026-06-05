// "Battle frame" rank, derived from the duel ladder (青铜→墨).
//
// Single source of truth: lib/duel-tier.ts. This file adapts that data into
// the Tier shape that TierFrame / SideNavTierBadge / TierCard render against.

import {
  POINTS_PER_SUB,
  readDuel,
  SUB_TIER_LABELS,
  SUBS_PER_TIER,
  TIERS as DUEL_TIERS,
  TOP_TIER_IDX,
  type Rank,
} from "@/lib/duel-tier";

export type Flair = "simple" | "dotted" | "double" | "patterned" | "shimmer";

export type Tier = {
  id: string;
  index: number;
  hanzi: string;   // seal char (铜/银/金/翠/朱/墨)
  name: string;    // English label
  zhName: string;  // Chinese label
  color: string;
  ring: string;
  flair: Flair;
};

// Flair scales with prestige — top two tiers get the showy frames.
const FLAIRS: Flair[] = ["simple", "simple", "dotted", "dotted", "patterned", "shimmer"];

export const TIERS: Tier[] = DUEL_TIERS.map((t, i) => ({
  id: t.en.toLowerCase(),
  index: i,
  hanzi: t.seal,
  name: t.en,
  zhName: t.zh,
  color: t.bg,
  ring: t.ring,
  flair: FLAIRS[i] ?? "simple",
}));

export function tierFor(rankOrIdx?: Rank | number | null): Tier {
  let idx: number;
  if (typeof rankOrIdx === "number") {
    idx = rankOrIdx;
  } else if (rankOrIdx) {
    idx = rankOrIdx.tierIdx;
  } else {
    idx = readDuel().rank.tierIdx;
  }
  return TIERS[Math.max(0, Math.min(TIERS.length - 1, idx))];
}

export function progressInTier(rank: Rank): {
  pct: number;
  toNext: number | null;
  subLabel: string | null;
  pointsInSub: number;
} {
  if (rank.tierIdx === TOP_TIER_IDX) {
    return { pct: 1, toNext: null, subLabel: null, pointsInSub: rank.points };
  }
  const stepsTotal = SUBS_PER_TIER * POINTS_PER_SUB;
  const stepsDone = rank.subIdx * POINTS_PER_SUB + rank.points;
  return {
    pct: stepsDone / stepsTotal,
    toNext: stepsTotal - stepsDone,
    subLabel: SUB_TIER_LABELS[rank.subIdx] ?? null,
    pointsInSub: rank.points,
  };
}
