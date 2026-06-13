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
export function pullOutfit(packId?: string): Outfit {
  // Restrict the pool to the picked pack's contents if the user opened
  // a themed pack; otherwise pull from the full catalogue. Inside the
  // pool we STILL respect rarity weights so legendaries stay scarce.
  const pack = packId ? PACKS.find((p) => p.id === packId) : null;
  const pool = pack
    ? OUTFITS.filter((o) => pack.outfitIds.includes(o.id))
    : OUTFITS;
  const r = Math.random() * 100;
  let bucket: Rarity = "common";
  if (r < RARITY_WEIGHT.legendary) bucket = "legendary";
  else if (r < RARITY_WEIGHT.legendary + RARITY_WEIGHT.rare) bucket = "rare";
  let byBucket = pool.filter((o) => o.rarity === bucket);
  // Pack might not contain that rarity → fall back stepwise so we
  // ALWAYS return something. Order: rare → common → whole pool.
  if (byBucket.length === 0) byBucket = pool.filter((o) => o.rarity === "rare");
  if (byBucket.length === 0) byBucket = pool.filter((o) => o.rarity === "common");
  if (byBucket.length === 0) byBucket = pool;
  return byBucket[Math.floor(Math.random() * byBucket.length)];
}

/** Pack price in coins. Single-pull pack for v1. */
export const PACK_PRICE = 50;

/* ─── Themed packs ──────────────────────────────────────────────────
 *
 * User: "你不是要不同等级的包，是要不同主题的". Each pack picks
 * a SUBSET of OUTFITS (theme-coherent) and the user opens THAT pack
 * to get a charm from that theme. Rarity still drives odds inside the
 * pack — so a legendary in a 4-outfit pack is much rarer than in the
 * full catalogue.
 *
 * Visual identity per pack drives the cover tile (PackTile in Vault):
 *   - cover    : two CSS gradient stops (start → end)
 *   - hanzi    : the giant watermark character on the cover
 *   - accent   : ribbon / button accent color
 */
export type Pack = {
  id: string;
  /** English name shown on tile + reveal. */
  name: string;
  /** Hanzi name (smaller, beneath). */
  nameZh: string;
  /** 1-line description shown on tile. */
  blurb: string;
  /** Big watermark glyph on the cover. */
  hanzi: string;
  /** Gradient stops, top-left → bottom-right. Used when `coverImage`
   *  is not provided, OR as the colour-matched fallback / background
   *  while the image is loading. */
  cover: { from: string; to: string };
  /** Accent button + ribbon colour (deep). */
  accent: string;
  /** Optional path to a real cover image. When set, the booster-pack
   *  tile renders <img> instead of the CSS gradient face. Should be a
   *  2:3 portrait PNG/JPG placed under /public (e.g. /packs/garden.png).
   *  Generated at 1024×1536; CSS clips the zig-zag tear strip at top
   *  and bottom, so leave ~10% safe area on those edges. */
  coverImage?: string;
  /** Pool of outfits this pack can drop. */
  outfitIds: string[];
};

export const PACKS: Pack[] = [
  {
    id: "garden",
    name: "Garden",
    nameZh: "庭园包",
    blurb: "Tea, bamboo, koi — the quiet courtyard.",
    hanzi: "园",
    cover: { from: "#6b8e5a", to: "#a8c98a" },
    accent: "#3f5d35",
    coverImage: "/packs/garden.png",
    outfitIds: ["bamboo", "tea-master", "fan", "koi-charm"],
  },
  {
    id: "festival",
    name: "Festival",
    nameZh: "节日包",
    blurb: "Lanterns, scarves and lunar nights.",
    hanzi: "节",
    cover: { from: "#c8362d", to: "#f3b14a" },
    accent: "#8a1f18",
    coverImage: "/packs/festival.png",
    outfitIds: ["lantern", "scarf", "straw-hat", "moon-rabbit"],
  },
  {
    id: "scholar",
    name: "Scholar",
    nameZh: "文人包",
    blurb: "Ink, brushes, and the patient study.",
    hanzi: "文",
    cover: { from: "#1a2440", to: "#4a5a8a" },
    accent: "#0d1227",
    coverImage: "/packs/scholar.png",
    outfitIds: ["glasses", "ink-brush", "fan", "phoenix"],
  },
  {
    id: "mythic",
    name: "Mythic",
    nameZh: "神兽包",
    blurb: "Dragons, phoenix, koi — legends only.",
    hanzi: "神",
    cover: { from: "#7a4dbf", to: "#e0a32c" },
    accent: "#3d2169",
    coverImage: "/packs/mythic.png",
    outfitIds: ["dragon-robe", "phoenix", "koi-charm", "moon-rabbit"],
  },
];
