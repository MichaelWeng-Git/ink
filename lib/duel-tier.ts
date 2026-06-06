"use client";

// Tier ladder for the 接龙 duel feature.
// 5 ranked tiers × 3 sub-tiers (III → II → I) + Ink (single, no sub).
// Points within a sub-tier: 0–99, fill to promote.

export type TierMeta = {
  zh: string;
  en: string;
  seal: string; // hanzi to render inside the seal-style badge
  bg: string; // CSS color or var
  ink: string; // foreground color on seal
  ring: string; // ring color
};

export const TIERS: TierMeta[] = [
  { zh: "青铜", en: "Bronze",   seal: "铜", bg: "#b88455", ink: "#fff4e6",            ring: "#6b4528" },
  { zh: "白银", en: "Silver",   seal: "银", bg: "#a8b2c0", ink: "#fff",               ring: "#3c4250" },
  { zh: "黄金", en: "Gold",     seal: "金", bg: "#e0b34a", ink: "#3d2a05",            ring: "#7a5c10" },
  { zh: "翡翠", en: "Jade",     seal: "翠", bg: "var(--jade)",     ink: "#fff",       ring: "var(--jade-deep)" },
  { zh: "朱砂", en: "Cinnabar", seal: "朱", bg: "var(--cinnabar)", ink: "#fff",       ring: "var(--cinnabar-deep)" },
  { zh: "墨",   en: "Ink",      seal: "墨", bg: "var(--foreground)", ink: "var(--background)", ring: "var(--foreground)" },
];

export const SUB_TIER_LABELS = ["III", "II", "I"];
export const TOP_TIER_IDX = TIERS.length - 1; // Ink
export const SUBS_PER_TIER = 3;
export const POINTS_PER_SUB = 100;

export type Rank = {
  tierIdx: number; // 0..TOP_TIER_IDX
  subIdx: number;  // 0..SUBS_PER_TIER-1 (always 0 for Ink)
  points: number;  // 0..POINTS_PER_SUB-1
};

export type DuelState = {
  rank: Rank;
  wins: number;
  losses: number;
  bestRank: Rank;
  history: MatchSummary[]; // most recent first, cap 20
};

export type MatchSummary = {
  ts: number;
  oppName: string;
  oppRank: Rank;
  myScore: number;
  oppScore: number;
  won: boolean;
  delta: number; // +/- points
};

const KEY = "ink.duel.v1";

const STARTING_RANK: Rank = { tierIdx: 0, subIdx: 0, points: 0 };
const DEFAULT_STATE: DuelState = {
  rank: STARTING_RANK,
  wins: 0,
  losses: 0,
  bestRank: STARTING_RANK,
  history: [],
};

export function readDuel(): DuelState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as DuelState;
    if (!parsed || !parsed.rank) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...parsed };
  } catch {
    return DEFAULT_STATE;
  }
}

export function writeDuel(s: DuelState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event("ink:duel"));
  } catch {}
}

// Linear "level index" for rank comparisons (0 = Bronze III, 15 = Ink)
export function rankLevel(r: Rank): number {
  if (r.tierIdx === TOP_TIER_IDX) return TOP_TIER_IDX * SUBS_PER_TIER;
  return r.tierIdx * SUBS_PER_TIER + r.subIdx;
}

export function rankCompare(a: Rank, b: Rank): number {
  const da = rankLevel(a) - rankLevel(b);
  if (da !== 0) return da;
  return a.points - b.points;
}

export function tierLabel(r: Rank): string {
  const t = TIERS[r.tierIdx];
  if (r.tierIdx === TOP_TIER_IDX) return t.zh;
  return `${t.zh} ${SUB_TIER_LABELS[r.subIdx]}`;
}

export function tierLabelEn(r: Rank): string {
  const t = TIERS[r.tierIdx];
  if (r.tierIdx === TOP_TIER_IDX) return t.en;
  return `${t.en} ${SUB_TIER_LABELS[r.subIdx]}`;
}

// LP awarded per match outcome based on opponent skill.
// Same tier: +25 win, -20 loss.
// Stronger opponent: more reward on win, less penalty on loss.
// Weaker opponent: less reward, more penalty.
export function awardPoints(myRank: Rank, oppRank: Rank, win: boolean): number {
  const diff = rankLevel(oppRank) - rankLevel(myRank); // positive: opp stronger
  if (win) return Math.max(10, Math.round(25 + diff * 3));
  return Math.min(-5, -Math.round(20 - diff * 3));
}

function bumpRank(rank: Rank, delta: number, demoteFromTier = 2 /* Gold */): Rank {
  let { tierIdx, subIdx, points } = rank;
  points += delta;

  // Promotion
  while (points >= POINTS_PER_SUB) {
    points -= POINTS_PER_SUB;
    if (tierIdx === TOP_TIER_IDX) {
      // Ink: clamp at 99 since no further promotion
      points = POINTS_PER_SUB - 1;
      break;
    }
    if (subIdx < SUBS_PER_TIER - 1) {
      subIdx++;
    } else {
      tierIdx++;
      subIdx = 0;
      // If we just landed on the top tier (Ink), force subIdx 0 and we're done climbing
    }
  }

  // Demotion (only at Gold and above; Bronze/Silver floor at 0)
  while (points < 0) {
    if (tierIdx < demoteFromTier) {
      points = 0;
      break;
    }
    if (subIdx > 0) {
      subIdx--;
      points += POINTS_PER_SUB;
    } else if (tierIdx > 0) {
      tierIdx--;
      subIdx = SUBS_PER_TIER - 1;
      points += POINTS_PER_SUB;
    } else {
      points = 0;
      break;
    }
  }

  return { tierIdx, subIdx, points };
}

export function applyMatchResult(
  oppRank: Rank,
  oppName: string,
  myScore: number,
  oppScore: number,
): DuelState {
  const s = readDuel();
  const won = myScore > oppScore;
  const draw = myScore === oppScore;
  let delta = 0;
  let newRank = s.rank;
  if (!draw) {
    delta = awardPoints(s.rank, oppRank, won);
    newRank = bumpRank(s.rank, delta);
  }

  const summary: MatchSummary = {
    ts: Date.now(),
    oppName,
    oppRank,
    myScore,
    oppScore,
    won,
    delta,
  };

  const next: DuelState = {
    rank: newRank,
    wins: s.wins + (won ? 1 : 0),
    losses: s.losses + (won || draw ? 0 : 1),
    bestRank: rankCompare(newRank, s.bestRank) > 0 ? newRank : s.bestRank,
    history: [summary, ...s.history].slice(0, 20),
  };
  writeDuel(next);
  // Also bump the monthly Duel season tally so /profile/medals can
  // surface "matches this month" + later award a monthly badge.
  // Dynamic import to avoid a load-time cycle with duel-seasons.ts.
  if (typeof window !== "undefined") {
    void import("@/lib/duel-seasons")
      .then((m) =>
        m.recordSeasonMatch(won ? "win" : draw ? "draw" : "loss"),
      )
      .catch(() => {});
  }
  return next;
}

export function resetDuel(): void {
  writeDuel(DEFAULT_STATE);
}
