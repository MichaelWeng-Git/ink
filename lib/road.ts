// 墨之路 (Mò's Road) — long-term progression spine.
//
// One unified metric: 词 mastered (from `knownCount()` in `lib/progress.ts`).
// Each milestone unlocks something concrete. HSK graduations are the major
// stops; the rest are feature unlocks (chat with 墨墨, daily reading, etc).

export type Milestone = {
  count: number;
  seal: string;       // hanzi shown inside the seal stamp
  label: string;      // short Chinese label
  reward: string;     // English subtitle — what unlocks here
  hsk?: 1 | 2 | 3 | 4 | 5 | 6 | 7; // mark HSK graduations
};

export const MILESTONES: Milestone[] = [
  { count: 0,     seal: "始", label: "你和墨墨见面",       reward: "first meeting" },
  { count: 30,    seal: "问", label: "词汇挑战解锁",       reward: "vocab daily" },
  { count: 100,   seal: "读", label: "阅读挑战解锁",       reward: "reading daily" },
  { count: 150,   seal: "一", label: "HSK 1 毕业",         reward: "permanent badge", hsk: 1 },
  { count: 300,   seal: "二", label: "HSK 2 毕业",         reward: "basic conversation", hsk: 2 },
  { count: 500,   seal: "写", label: "写第一篇日记",       reward: "handwriting essay" },
  { count: 600,   seal: "三", label: "HSK 3 毕业",         reward: "stories get richer", hsk: 3 },
  { count: 1000,  seal: "书", label: "墨墨故事第一卷",     reward: "finish 100-page book" },
  { count: 1200,  seal: "四", label: "HSK 4 毕业",         reward: "advanced reading", hsk: 4 },
  { count: 2500,  seal: "闻", label: "HSK 5 毕业",         reward: "read the news", hsk: 5 },
  { count: 3500,  seal: "说", label: "可以正常对话",       reward: "daily fluency" },
  { count: 5000,  seal: "小", label: "HSK 6 毕业",         reward: "read novels", hsk: 6 },
  { count: 8000,  seal: "学", label: "流利 · 学术阅读",     reward: "essays & academic" },
  { count: 11000, seal: "母", label: "HSK 9 · 接近母语",   reward: "native-adjacent", hsk: 7 },
];

export const TOTAL_GOAL = MILESTONES[MILESTONES.length - 1].count;

export type RoadPosition = {
  passed: Milestone[];    // milestones already reached (inclusive of starter at 0)
  next: Milestone | null; // the next unreached milestone
  toNext: number;         // 词 needed to reach next
  hskGraduated: number;   // 0 if no HSK passed, else max HSK level passed
};

export function positionOf(known: number): RoadPosition {
  const passed = MILESTONES.filter((m) => known >= m.count);
  const next = MILESTONES.find((m) => known < m.count) ?? null;
  const toNext = next ? next.count - known : 0;
  const hskGraduated = passed
    .filter((m) => m.hsk !== undefined)
    .reduce((acc, m) => Math.max(acc, m.hsk ?? 0), 0);
  return { passed, next, toNext, hskGraduated };
}

/**
 * Pick the daily challenge HSK level from the user's road position.
 * They take the challenge for the level they're currently *working through*,
 * not the one they've already graduated.
 * Available decks: HSK 1-4. Beyond 1200 词, still serve HSK 4 challenges
 * (until higher-tier decks ship).
 */
export function challengeLevelFromKnown(known: number): 1 | 2 | 3 | 4 {
  if (known < 150) return 1;
  if (known < 300) return 2;
  if (known < 600) return 3;
  return 4;
}
