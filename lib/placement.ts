"use client";

import type { HSKCourseLevel } from "./hsk-courses";

const KEY = "ink.placement.v1";

export type Placement = {
  /** Highest HSK level the user has unlocked via a placement test (or the
   *  default ground floor of 1). Acts as the gate for jumping ahead. */
  unlocked: HSKCourseLevel;
  /** The level the user is currently studying — may be anywhere from 1
   *  up to `unlocked`. Lets a HSK 4 learner drop back to HSK 2 for
   *  revision without giving up their unlocked ceiling. Falls back to
   *  `unlocked` when unset (e.g. legacy data, or first run). */
  current?: HSKCourseLevel;
};

const DEFAULT: Placement = { unlocked: 1 };

const LEVELS: HSKCourseLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function readPlacement(): Placement {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const v = JSON.parse(raw) as Placement;
    if (!v || !LEVELS.includes(v.unlocked)) return DEFAULT;
    const out: Placement = { unlocked: v.unlocked };
    if (v.current && LEVELS.includes(v.current) && v.current <= v.unlocked) {
      out.current = v.current;
    }
    return out;
  } catch {
    return DEFAULT;
  }
}

/** Convenience: the level the user is *currently* working on. Defaults
 *  to `unlocked` when no explicit current is set. */
export function readCurrentLevel(): HSKCourseLevel {
  const p = readPlacement();
  return p.current ?? p.unlocked;
}

function writePlacement(p: Placement) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new Event("ink:placement"));
  } catch {}
}

export function unlockLevel(level: HSKCourseLevel) {
  if (typeof window === "undefined") return;
  const p = readPlacement();
  if (level <= p.unlocked) return;
  // Unlocking a new level also makes it the active one — the user just
  // proved themselves at this level, drop them right onto its path.
  writePlacement({ unlocked: level, current: level });
}

/** Switch the *current* (display) level without changing the unlocked
 *  ceiling. Caller is responsible for gating: pass only levels ≤
 *  `unlocked` here. For jumps above the ceiling, run a PlacementTest
 *  first (which calls `unlockLevel` on pass). */
export function setCurrentLevel(level: HSKCourseLevel) {
  if (typeof window === "undefined") return;
  const p = readPlacement();
  if (level > p.unlocked) return; // refuse silently — needs a test
  writePlacement({ unlocked: p.unlocked, current: level });
}

export function isUnlocked(level: HSKCourseLevel): boolean {
  return readPlacement().unlocked >= level;
}
