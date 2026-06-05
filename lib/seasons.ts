// Seasonal flavor for the daily-challenge medal system.
//
// Each 30-day season ("episode") gets a unique theme: a motif hanzi that
// replaces the generic 🥇🥈🥉 stamp on every medal earned that season, a tint
// color, a poetic name. The themes rotate through a 12-season cycle (≈1 year
// of seasons), so collectors see real variety and old seasons literally cannot
// be re-earned — that's where the scarcity comes from.

import type { Badge, ChallengeType } from "@/lib/daily-challenge";
import { getMyBadges } from "@/lib/daily-challenge";

export const SEASON_LENGTH_DAYS = 30;
export const SEASON_EPOCH = new Date(2026, 0, 1); // Jan 1 2026

export type SeasonTheme = {
  index: number;       // 0–11 within the year cycle
  motif: string;       // 1-char hanzi that becomes the medal stamp
  name: { zh: string; en: string };
  color: string;       // a CSS var name without leading --
  blurb: string;
};

// 12 themed rotations, evocative of the Chinese seasonal calendar (节气).
// Order is poetic, not strictly calendrical.
const THEMES: SeasonTheme[] = [
  { index: 0,  motif: "桃", name: { zh: "桃花季", en: "Peach Bloom" },   color: "rose",     blurb: "Spring's first warm pink." },
  { index: 1,  motif: "雨", name: { zh: "谷雨季", en: "Spring Rain" },   color: "sky",      blurb: "Soft rain wakes the fields." },
  { index: 2,  motif: "茶", name: { zh: "新茶季", en: "First Tea" },     color: "jade",     blurb: "Tender leaves, clear cups." },
  { index: 3,  motif: "莲", name: { zh: "荷莲季", en: "Lotus Pond" },    color: "ocean",    blurb: "Summer's quiet bloom." },
  { index: 4,  motif: "蝉", name: { zh: "鸣蝉季", en: "Cicada Song" },   color: "forest",   blurb: "Heat ringing in the trees." },
  { index: 5,  motif: "桂", name: { zh: "桂香季", en: "Osmanthus" },     color: "apricot",  blurb: "Autumn's first sweet breath." },
  { index: 6,  motif: "枫", name: { zh: "红枫季", en: "Red Maple" },     color: "cinnabar", blurb: "Slopes turn slow scarlet." },
  { index: 7,  motif: "月", name: { zh: "中秋季", en: "Moon Festival" }, color: "plum",     blurb: "Whole sky, whole heart." },
  { index: 8,  motif: "露", name: { zh: "白露季", en: "White Dew" },     color: "sky",      blurb: "Mornings turn silver." },
  { index: 9,  motif: "梅", name: { zh: "寒梅季", en: "Winter Plum" },   color: "rose",     blurb: "Bloom against the cold." },
  { index: 10, motif: "雪", name: { zh: "瑞雪季", en: "Auspicious Snow" }, color: "ocean",  blurb: "Still nights, soft world." },
  { index: 11, motif: "灯", name: { zh: "上元季", en: "Lantern Light" }, color: "bronze",   blurb: "New year, warm windows." },
];

// ── Mapping date → season number → theme ─────────────────────────

export function seasonOfDate(date: Date | string): number {
  const d = typeof date === "string" ? parseLocalDate(date) : date;
  const days = Math.floor((d.getTime() - SEASON_EPOCH.getTime()) / 86_400_000);
  return Math.floor(days / SEASON_LENGTH_DAYS) + 1;
}

export function themeForSeason(season: number): SeasonTheme {
  const i = ((season - 1) % THEMES.length + THEMES.length) % THEMES.length;
  return THEMES[i];
}

export function currentSeasonNumber(): number {
  return seasonOfDate(new Date());
}

export function currentTheme(): SeasonTheme {
  return themeForSeason(currentSeasonNumber());
}

function parseLocalDate(s: string): Date {
  // s is "YYYY-MM-DD"; build a local-time Date to match Badge.date format.
  const [y, m, d] = s.split("-").map((x) => Number(x));
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

// ── Set bonuses ──────────────────────────────────────────────────

export type SetBonus = {
  id: "trifecta" | "seven-day" | "champion";
  zh: string;
  en: string;
  desc: string;
  icon: string;
  unlocked: boolean;
  progress: number; // 0–1
  detail: string;   // "2 of 3" / "5 / 7" etc.
};

export type SeasonStats = {
  season: number;
  theme: SeasonTheme;
  badges: Badge[];
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  uniqueDays: number;
  bonuses: SetBonus[];
};

export function statsForSeason(season: number): SeasonStats {
  const theme = themeForSeason(season);
  const all = getMyBadges();
  const badges = all.filter((b) => seasonOfDate(b.date) === season);

  const gold = badges.filter((b) => b.rank === 1);
  const silver = badges.filter((b) => b.rank === 2);
  const bronze = badges.filter((b) => b.rank === 3);

  // Trifecta: gold on vocab + reading + writing in the same season
  const goldTypes = new Set<ChallengeType>(gold.map((b) => b.type));
  const trifectaProgress = (["vocab", "reading", "writing"] as ChallengeType[]).filter((t) =>
    goldTypes.has(t),
  ).length;

  // Seven-day streak within the season
  const dates = [...new Set(badges.map((b) => b.date))].sort();
  let longestRun = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const d of dates) {
    const cur = parseLocalDate(d);
    if (prev && (cur.getTime() - prev.getTime()) === 86_400_000) run += 1;
    else run = 1;
    if (run > longestRun) longestRun = run;
    prev = cur;
  }

  // Champion: ≥4 gold in any single type
  const goldByType: Record<string, number> = {};
  for (const b of gold) goldByType[b.type] = (goldByType[b.type] ?? 0) + 1;
  const maxTypeGold = Object.values(goldByType).reduce((m, n) => Math.max(m, n), 0);

  const bonuses: SetBonus[] = [
    {
      id: "trifecta",
      zh: "三连环",
      en: "Trifecta",
      desc: "金牌词汇 + 阅读 + 写作各一枚",
      icon: "三",
      unlocked: trifectaProgress >= 3,
      progress: trifectaProgress / 3,
      detail: `${trifectaProgress} / 3`,
    },
    {
      id: "seven-day",
      zh: "七日不辍",
      en: "Seven Days",
      desc: "本季连续 7 天拿到任何奖牌",
      icon: "七",
      unlocked: longestRun >= 7,
      progress: Math.min(1, longestRun / 7),
      detail: `${Math.min(longestRun, 7)} / 7`,
    },
    {
      id: "champion",
      zh: "季冠",
      en: "Season Champion",
      desc: "本季任一类型 ≥ 4 枚金牌",
      icon: "冠",
      unlocked: maxTypeGold >= 4,
      progress: Math.min(1, maxTypeGold / 4),
      detail: `${Math.min(maxTypeGold, 4)} / 4`,
    },
  ];

  return {
    season,
    theme,
    badges,
    goldCount: gold.length,
    silverCount: silver.length,
    bronzeCount: bronze.length,
    uniqueDays: dates.length,
    bonuses,
  };
}

// All distinct seasons the user has ever earned a badge in, newest first.
export function allEarnedSeasons(): number[] {
  const seen = new Set<number>();
  for (const b of getMyBadges()) seen.add(seasonOfDate(b.date));
  return [...seen].sort((a, b) => b - a);
}
