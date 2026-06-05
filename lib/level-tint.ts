// Single source of truth for "which color belongs to which HSK level."
// Every /today surface — section banner, current node, continue bar — pulls
// from here so the page color-codes itself by what you're learning.
// Mirrors the PlacementTest's palette so the entire app stays consistent.

import type { HSKCourseLevel } from "@/lib/hsk-courses";

export type LevelTint = {
  /** Solid color (CSS var) for the level's brand */
  solid: string;
  /** Deeper variant for shadow ridges and pressed-button states */
  deep: string;
  /** Soft pastel for backgrounds / fills */
  soft: string;
  /** Tailwind-style text color class for "text-*-deep" usages */
  textClass: string;
  /** Chinese label fragment used in section labels */
  zh: string;
};

export const LEVEL_TINTS: Record<HSKCourseLevel, LevelTint> = {
  1: { solid: "var(--cinnabar)", deep: "var(--cinnabar-deep)", soft: "var(--cinnabar-soft)", textClass: "text-cinnabar-deep", zh: "一级" },
  2: { solid: "var(--jade)",     deep: "var(--jade-deep)",     soft: "var(--jade-soft)",     textClass: "text-jade-deep",     zh: "二级" },
  3: { solid: "var(--sky)",      deep: "var(--sky-deep)",      soft: "var(--sky-soft)",      textClass: "text-sky-deep",      zh: "三级" },
  4: { solid: "var(--plum)",     deep: "var(--plum-deep)",     soft: "var(--plum-soft)",     textClass: "text-plum",          zh: "四级" },
  5: { solid: "var(--apricot)",  deep: "var(--apricot-deep)",  soft: "var(--apricot-soft)",  textClass: "text-apricot-deep",  zh: "五级" },
  6: { solid: "var(--rose)",     deep: "var(--rose-deep)",     soft: "var(--rose-soft)",     textClass: "text-rose-deep",     zh: "六级" },
  7: { solid: "var(--ocean)",    deep: "var(--ocean-deep)",    soft: "var(--ocean-soft)",    textClass: "text-ocean-deep",    zh: "七级" },
  8: { solid: "var(--forest)",   deep: "var(--forest-deep)",   soft: "var(--forest-soft)",   textClass: "text-forest-deep",   zh: "八级" },
  9: { solid: "var(--bronze)",   deep: "var(--bronze-deep)",   soft: "var(--bronze-soft)",   textClass: "text-bronze-deep",   zh: "九级" },
};

export function tintFor(level: HSKCourseLevel): LevelTint {
  return LEVEL_TINTS[level] ?? LEVEL_TINTS[1];
}
