"use client";

import PlayHero from "@/components/PlayHero";

/**
 * /today's hero is the shared dark "Play" card (Create / Join). Thin
 * wrapper just to keep the page-level import name and add the bottom
 * margin spacing /today wants.
 */
export default function TodayHero() {
  return <PlayHero className="mb-7" />;
}
