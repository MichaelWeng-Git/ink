"use client";

/**
 * Per-game "your stat" reader. Each game card on /game gets a tiny chip
 * showing what you've done so far — no new storage, pulled from existing
 * stores. Reads run on the client only (localStorage), so callers must
 * gate on mounted=true to avoid hydration mismatch.
 *
 * Returns null when the user has never played a game (so the chip stays
 * hidden and the tile doesn't grow a "0" badge that looks broken).
 */

import { highestCleared } from "@/lib/ink-rumble-progress";
import { readDuel } from "@/lib/duel-tier";
import { getPlays } from "@/lib/game-plays";

const WD_BEST_KEY = "ink:word-dragon:best";
const TS_BEST_KEY = "ink.toneSleuth.best.v2";

function readInt(key: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export type GameStat = {
  /** Short label that fits on the chip — "2/5 cleared", "BEST 14", "5×". */
  label: string;
  /** True if the user has actually played; false → tile shows nothing. */
  has: boolean;
};

export function statForGame(id: string): GameStat | null {
  switch (id) {
    case "ink-rumble": {
      const cleared = Math.max(0, highestCleared() + 1); // 0..5
      if (cleared <= 0) return null;
      return { label: `${cleared}/5 cleared`, has: true };
    }
    case "word-dragon": {
      const best = readInt(WD_BEST_KEY);
      if (best <= 0) return null;
      return { label: `Best ${best}`, has: true };
    }
    case "tone-sleuth": {
      const best = readInt(TS_BEST_KEY);
      if (best <= 0) return null;
      return { label: `Best ${best}/5`, has: true };
    }
    case "duel": {
      const d = readDuel();
      const played = (d.wins ?? 0) + (d.losses ?? 0);
      if (played <= 0) return null;
      const TIER_NAMES = ["Bronze", "Silver", "Gold", "Jade", "Diamond", "Ink"];
      const name = TIER_NAMES[d.rank.tierIdx] ?? "Ranked";
      return { label: name, has: true };
    }
    case "brain-teaser":
    case "chinese-memes":
    case "idiom-fill":
    case "shop": {
      const plays = getPlays(id);
      if (plays <= 0) return null;
      return { label: `${plays}× played`, has: true };
    }
    default:
      return null;
  }
}
