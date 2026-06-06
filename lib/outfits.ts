/**
 * Mò Mò 装扮 catalogue. Each outfit can be pulled from the Vault's
 * pack. Rarity weights drive the pull odds; cosmetic-only.
 *
 * Visual is kept light for v1 — each outfit has a glyph (emoji or
 * hanzi) + an accent colour. The mascot renderer can show the glyph
 * as a small badge next to the InkBuddy in a later polish pass.
 */

export type Rarity = "common" | "rare" | "legendary";

export type Outfit = {
  id: string;
  name: string;
  rarity: Rarity;
  glyph: string;       // emoji or hanzi
  tint: string;        // CSS color for accent
  blurb: string;       // 1-line flavour shown on pull
};

export const OUTFITS: Outfit[] = [
  // ─── Common (drops 65%) ───────────────────────────────────────
  { id: "straw-hat",  name: "Straw hat",    rarity: "common",    glyph: "🧢", tint: "#c8a86a", blurb: "Good for a sunny harvest day." },
  { id: "scarf",      name: "Red scarf",    rarity: "common",    glyph: "🧣", tint: "#c8362d", blurb: "Wraps around like a brushstroke." },
  { id: "glasses",    name: "Reading specs",rarity: "common",    glyph: "🤓", tint: "#3a4a6e", blurb: "For when you're hitting the books." },
  { id: "bamboo",     name: "Bamboo leaf",  rarity: "common",    glyph: "🎋", tint: "#4a8a5c", blurb: "A token from the green grove." },
  { id: "fan",        name: "Folding fan",  rarity: "common",    glyph: "🪭", tint: "#a35c3f", blurb: "A scholar's quiet poise." },
  { id: "lantern",    name: "Paper lantern",rarity: "common",    glyph: "🏮", tint: "#c45e3d", blurb: "Glows warm at dusk." },

  // ─── Rare (drops 28%) ─────────────────────────────────────────
  { id: "tea-master", name: "Tea master",   rarity: "rare",      glyph: "🍵", tint: "#6b8e5a", blurb: "Steeps wisdom one cup at a time." },
  { id: "ink-brush",  name: "Ink brush",    rarity: "rare",      glyph: "🖌", tint: "#1a2440", blurb: "The tool of the calm hand." },
  { id: "moon-rabbit",name: "Moon rabbit",  rarity: "rare",      glyph: "🐰", tint: "#7a8cb8", blurb: "Counts mortar pestles, not minutes." },
  { id: "koi-charm",  name: "Koi charm",    rarity: "rare",      glyph: "🐟", tint: "#d4823c", blurb: "Swims upstream, lands a wish." },

  // ─── Legendary (drops 7%) ─────────────────────────────────────
  { id: "dragon-robe",name: "Dragon robe",  rarity: "legendary", glyph: "🐉", tint: "#b8893a", blurb: "Threaded with five clawed roars." },
  { id: "phoenix",    name: "Jade phoenix", rarity: "legendary", glyph: "🪶", tint: "#7a4dbf", blurb: "Burns with quiet brilliance." },
];

const RARITY_WEIGHT: Record<Rarity, number> = {
  common: 65,
  rare: 28,
  legendary: 7,
};

export const RARITY_LABEL: Record<Rarity, string> = {
  common: "Common",
  rare: "Rare",
  legendary: "Legendary",
};

export const RARITY_COLOR: Record<Rarity, { base: string; deep: string }> = {
  common:    { base: "#9aa3b8", deep: "#4a5070" },
  rare:      { base: "#5b8def", deep: "#2c5fb0" },
  legendary: { base: "#e0a32c", deep: "#9b6e0a" },
};

export function outfitById(id: string): Outfit | undefined {
  return OUTFITS.find((o) => o.id === id);
}

/** Roll one outfit using rarity-weighted random. */
export function pullOutfit(): Outfit {
  const r = Math.random() * 100;
  let bucket: Rarity = "common";
  if (r < RARITY_WEIGHT.legendary) bucket = "legendary";
  else if (r < RARITY_WEIGHT.legendary + RARITY_WEIGHT.rare) bucket = "rare";
  const pool = OUTFITS.filter((o) => o.rarity === bucket);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Pack price in coins. Single-pull pack for v1. */
export const PACK_PRICE = 50;
