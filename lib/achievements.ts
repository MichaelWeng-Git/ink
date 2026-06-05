// Achievements — milestones in the Hanzi-dex. Each one is a small "you've
// crossed this threshold" marker. No social comparison, no points, no
// streaks. Just visible thresholds that you'll want to fill in.
//
// Computed from your Progress + Placement data. Pure functions, no storage —
// achievements are re-derived on every render so they're always in sync.

import type { Progress } from "@/lib/progress";
import type { HSKLevel } from "@/lib/curriculum";

export type Achievement = {
  id: string;
  hanzi: string;          // the seal-character on the badge
  label: string;          // short English
  zh: string;             // short Chinese
  tint: "cinnabar" | "jade" | "sky" | "plum" | "apricot" | "rose" | "ocean" | "forest" | "bronze";
  unlocked: boolean;
  hint: string;           // shown when locked — "what do I have to do?"
};

type WordsMap = NonNullable<Progress["words"]>;

function knownCount(words: WordsMap): number {
  return Object.values(words).filter(
    (w) => w.rating === "good" && w.reps >= 1,
  ).length;
}

function masteredCount(words: WordsMap): number {
  return Object.values(words).filter(
    (w) => w.rating === "good" && w.reps >= 3,
  ).length;
}

function daysShown(progress: Progress): number {
  return Object.values(progress.activity ?? {}).filter((n) => n > 0).length;
}

export function computeAchievements(
  progress: Progress,
  unlocked: HSKLevel,
): Achievement[] {
  const known = knownCount(progress.words ?? {});
  const mastered = masteredCount(progress.words ?? {});
  const days = daysShown(progress);

  const out: Achievement[] = [];

  // Collection milestones
  out.push({
    id: "first-card",
    hanzi: "始",
    label: "First card",
    zh: "第一张",
    tint: "cinnabar",
    unlocked: known >= 1,
    hint: "Rate any word as 'good' once.",
  });
  out.push({
    id: "ten-cards",
    hanzi: "十",
    label: "10 cards",
    zh: "十张",
    tint: "jade",
    unlocked: known >= 10,
    hint: "Collect 10 words.",
  });
  out.push({
    id: "fifty-cards",
    hanzi: "五十",
    label: "50 cards",
    zh: "五十张",
    tint: "sky",
    unlocked: known >= 50,
    hint: "Collect 50 words.",
  });
  out.push({
    id: "hundred-cards",
    hanzi: "百",
    label: "100 cards",
    zh: "一百张",
    tint: "plum",
    unlocked: known >= 100,
    hint: "Collect 100 words.",
  });
  out.push({
    id: "five-hundred",
    hanzi: "五百",
    label: "500 cards",
    zh: "五百张",
    tint: "rose",
    unlocked: known >= 500,
    hint: "Collect 500 words.",
  });

  // Mastery milestones
  out.push({
    id: "first-master",
    hanzi: "熟",
    label: "First mastered",
    zh: "首次熟练",
    tint: "apricot",
    unlocked: mastered >= 1,
    hint: "Rate a word 'good' three times — it'll glow.",
  });
  out.push({
    id: "ten-master",
    hanzi: "巧",
    label: "10 mastered",
    zh: "十张熟练",
    tint: "forest",
    unlocked: mastered >= 10,
    hint: "Master ten words.",
  });

  // HSK progression
  out.push({
    id: "hsk-2",
    hanzi: "二",
    label: "HSK 2 unlocked",
    zh: "二级开启",
    tint: "jade",
    unlocked: unlocked >= 2,
    hint: "Pass the HSK 1 placement test.",
  });
  out.push({
    id: "hsk-4",
    hanzi: "四",
    label: "HSK 4 unlocked",
    zh: "四级开启",
    tint: "plum",
    unlocked: unlocked >= 4,
    hint: "Pass placement up through HSK 4.",
  });
  out.push({
    id: "hsk-6",
    hanzi: "六",
    label: "HSK 6 unlocked",
    zh: "六级开启",
    tint: "rose",
    unlocked: unlocked >= 6,
    hint: "Reach HSK 6 — advanced.",
  });
  out.push({
    id: "hsk-9",
    hanzi: "九",
    label: "Sage",
    zh: "九级",
    tint: "bronze",
    unlocked: unlocked >= 9,
    hint: "Reach HSK 9 — the sage tier.",
  });

  // Consistency (cumulative, never breakable)
  out.push({
    id: "week",
    hanzi: "周",
    label: "7 days",
    zh: "七天",
    tint: "sky",
    unlocked: days >= 7,
    hint: "Show up on seven different days. They don't need to be in a row.",
  });
  out.push({
    id: "month",
    hanzi: "月",
    label: "30 days",
    zh: "三十天",
    tint: "ocean",
    unlocked: days >= 30,
    hint: "Show up on thirty different days.",
  });

  return out;
}
