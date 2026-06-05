// Weekly leaderboard for the duel feature.
// Until real multiplayer is wired up, this returns an empty list — the UI
// renders an empty-board state ("be the first to score this week").

import { type Rank } from "@/lib/duel-tier";

export type LeaderboardEntry = {
  position: number;
  name: string;
  rank: Rank;
  wins: number;
};

export function weekKey(d: Date = new Date()): string {
  const year = d.getFullYear();
  const start = new Date(year, 0, 1);
  const diff = (d.getTime() - start.getTime()) / 86_400_000;
  const week = Math.floor(diff / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

/**
 * Weekly leaderboard. Real backend will populate this when multiplayer ships.
 * Until then, return an empty list — UI shows an "empty board" state.
 */
export function generateLeaderboard(_count = 10): LeaderboardEntry[] {
  return [];
}

export type Season = {
  number: number;
  daysIn: number;
  daysLeft: number;
  lengthDays: number;
};

const SEASON_EPOCH = new Date(2026, 0, 1);
const SEASON_LENGTH_DAYS = 30;

export function getSeason(now: Date = new Date()): Season {
  const days = Math.floor(
    (now.getTime() - SEASON_EPOCH.getTime()) / 86_400_000,
  );
  const number = Math.floor(days / SEASON_LENGTH_DAYS) + 1;
  const daysIn = ((days % SEASON_LENGTH_DAYS) + SEASON_LENGTH_DAYS) % SEASON_LENGTH_DAYS;
  const daysLeft = SEASON_LENGTH_DAYS - daysIn;
  return { number, daysIn, daysLeft, lengthDays: SEASON_LENGTH_DAYS };
}
