// Bot opponents for the duel. Skinned as players with names, avatars, and
// tier-banded skill. Used until real-time multiplayer is wired up.

import type { Rank } from "@/lib/duel-tier";
import { TIERS, TOP_TIER_IDX, SUBS_PER_TIER, rankLevel } from "@/lib/duel-tier";

// Pool of bot display names. Mix of Chinese and international handles so the
// lobby looks like a real player base.
const NAMES = [
  "小雨", "辰星", "海子", "墨白", "青禾", "野鹤", "竹影", "夜航",
  "Léo", "Lena", "Hari", "Naomi", "Kai", "Mei", "Jun", "Theo",
  "阿森", "知遥", "弦月", "南风", "桃笙", "雪川", "Owen", "Hana",
  "千鹤", "Skye", "Riku", "Mira", "白鹿", "Soren",
];

// Avatar seal hanzi — single character used inside the avatar circle.
const AVATAR_HANZI = ["山", "川", "月", "云", "风", "竹", "石", "鹿", "鹤", "梅", "墨", "雪"];

export type Bot = {
  name: string;
  avatarHanzi: string;
  avatarHue: number; // 0..360 for hsl tinting
  rank: Rank;
  // Skill profile: probability of picking correctly + average think time
  skill: { accuracy: number; thinkMs: number; thinkJitterMs: number };
};

function hash(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Generate a fake opponent whose rank is near `myRank` and whose skill scales
 * with their rank. Names + avatar derived from a seeded random so the same
 * "player" feels persistent during a session if the seed is reused.
 */
export function generateOpponent(myRank: Rank, seed?: string): Bot {
  const name = seed ? NAMES[hash(seed) % NAMES.length] : rand(NAMES);
  const avatarHanzi = seed
    ? AVATAR_HANZI[(hash(seed) >> 4) % AVATAR_HANZI.length]
    : rand(AVATAR_HANZI);
  const avatarHue = seed ? hash(name) % 360 : Math.floor(Math.random() * 360);

  // Opponent rank within ±2 sub-tier levels of player, with floor 0 and cap top
  const myLevel = rankLevel(myRank);
  const drift = Math.floor(Math.random() * 5) - 2; // -2..+2
  const oppLevel = clamp(
    myLevel + drift,
    0,
    TOP_TIER_IDX * SUBS_PER_TIER,
  );
  const oppTierIdx =
    oppLevel >= TOP_TIER_IDX * SUBS_PER_TIER
      ? TOP_TIER_IDX
      : Math.floor(oppLevel / SUBS_PER_TIER);
  const oppSubIdx = oppTierIdx === TOP_TIER_IDX ? 0 : oppLevel % SUBS_PER_TIER;
  const rank: Rank = {
    tierIdx: oppTierIdx,
    subIdx: oppSubIdx,
    points: Math.floor(Math.random() * 100),
  };

  // Skill scales with rank: Bronze ~55% accuracy, Ink ~95%
  const accuracy = clamp(0.55 + rankLevel(rank) * 0.027, 0.5, 0.96);
  const thinkMs = clamp(2400 - rankLevel(rank) * 90, 900, 2600);
  const thinkJitterMs = 700;

  return {
    name,
    avatarHanzi,
    avatarHue,
    rank,
    skill: { accuracy, thinkMs, thinkJitterMs },
  };
}

/**
 * Simulate the bot's pick for a single round.
 * Returns: { correct: boolean, thinkMs: number }
 */
export function simulateBotPick(
  bot: Bot,
): { correct: boolean; thinkMs: number } {
  const correct = Math.random() < bot.skill.accuracy;
  const jitter = (Math.random() - 0.5) * bot.skill.thinkJitterMs;
  const thinkMs = Math.max(400, Math.round(bot.skill.thinkMs + jitter));
  return { correct, thinkMs };
}

export function tierColor(rank: Rank): string {
  return TIERS[rank.tierIdx].bg;
}
