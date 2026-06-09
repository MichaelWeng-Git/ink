/**
 * Ink Rumble — recipe-based sentence-building game, mechanically faithful
 * to Ratio Rumble.
 *
 * Ratio Rumble's actual core loop (researched, not guessed):
 *
 *   1. Recipe shows a TARGET RATIO of potion colors (e.g. 0.5 green : 1 blue)
 *   2. Grid has colored potions, some with ×N multipliers
 *   3. Player CLICKS potions into the cauldron, accumulating per-color counts
 *   4. When the cauldron's color counts MATCH the recipe ratio, attack works
 *   5. Wrong-color potions or extras → counts don't match → no damage / penalty
 *   6. Defuse: nuke a problematic color out of the grid for this round
 *
 * The actual lesson is PROPORTIONAL REASONING — pattern recognition,
 * counting, multipliers, ratio normalization.
 *
 * Ink Rumble's mapping:
 *
 *   Recipe ratio   →  Sentence RECIPE: list of required word ROLES
 *                     ("1 subject + 1 verb + 1 object")
 *   Colored potion →  Word tile with a ROLE tag (主 subject, 动 verb,
 *                     宾 object, 时 time, 地 place, 连 connector)
 *   ×N multiplier  →  HSK tier (tier 2 = 1.5× damage, tier 3 = 2×)
 *   Cauldron       →  YOUR SENTENCE area — shows which recipe slots
 *                     are filled, in real time
 *   Attack works   →  All required slots filled → Attack lights up
 *   Wrong potion   →  Decoy tile (doesn't fill any slot) → penalty
 *   Defuse         →  Sweep all decoy tiles out of the current pool
 *
 * The lesson is GRAMMATICAL RECOGNITION — identify which word fills
 * which role, and assemble a complete sentence structure.
 */

export type Tier = 1 | 2 | 3;

/** Grammatical role of a tile. Drives slot matching + tile color. */
export type Role =
  | "subject"   // 我, 你, 他
  | "verb"      // 喜欢, 去, 吃
  | "object"    // 苹果, 茶, 朋友 (concrete nouns as objects)
  | "time"      // 今天, 明天, 中午
  | "place"     // 学校, 北京, 家
  | "connect"   // 和, 也, 一起
  | "modifier"  // 很, 不, 的 (intensifier / negation / particle)
  | "decoy";    // doesn't fit any current recipe slot

export type Word = {
  hanzi: string;
  pinyin: string;
  en: string;
  tier: Tier;
  role: Role;
};

// ─── Visual mapping for roles (CSS vars from the InkLearn palette) ─

export type EnemyAccent = "cinnabar" | "jade" | "breeze" | "plum" | "honey" | "indigo";

export const ROLE_LABEL: Record<Role, { zh: string; en: string }> = {
  subject:  { zh: "主", en: "Subject" },
  verb:     { zh: "动", en: "Verb" },
  object:   { zh: "宾", en: "Object" },
  time:     { zh: "时", en: "Time" },
  place:    { zh: "地", en: "Place" },
  connect:  { zh: "连", en: "Connect" },
  modifier: { zh: "饰", en: "Modifier" },
  decoy:    { zh: "?", en: "Decoy" },
};

export function roleColor(role: Role): { base: string; soft: string; deep: string } {
  switch (role) {
    case "subject":  return { base: "var(--jade)",       soft: "var(--jade-soft)",       deep: "var(--jade-deep)" };
    case "verb":     return { base: "var(--cinnabar)",   soft: "var(--cinnabar-soft)",   deep: "var(--cinnabar-deep)" };
    case "object":   return { base: "var(--breeze)",     soft: "var(--breeze-soft)",     deep: "var(--breeze-deep)" };
    case "time":     return { base: "var(--plum)",       soft: "var(--plum-soft)",       deep: "var(--plum-deep)" };
    case "place":    return { base: "var(--breeze-deep)",soft: "var(--breeze-soft)",     deep: "var(--breeze-deep)" };
    case "connect":  return { base: "var(--foreground)", soft: "var(--muted)",           deep: "var(--foreground)" };
    case "modifier": return { base: "var(--cinnabar-deep)", soft: "var(--cinnabar-soft)", deep: "var(--cinnabar-deep)" };
    case "decoy":    return { base: "var(--border)",     soft: "var(--background)",      deep: "var(--muted-foreground)" };
  }
}

// ─── Mission = a sentence recipe + a pool of tiles ─────────────────

/** A recipe slot — one required role in the sentence. Order matters
 *  for display only (the evaluator matches by role, not position). */
export type RecipeSlot = {
  role: Role;
  /** Optional override of the displayed Chinese label.
   *  Default uses ROLE_LABEL[role]. */
  labelOverride?: string;
  /** Optional hanzi whitelist — if present, ONLY tiles whose hanzi is
   *  in this list satisfy the slot. Otherwise the slot accepts any tile
   *  of matching role. This is what stops a chain like 我学朋友 from
   *  counting as a valid answer to 你喜欢什么 — the verb slot pins
   *  itself to 喜欢/爱, not just "any verb". */
  allow?: string[];
};

export type Mission = {
  id: string;
  prompt: string;
  promptEn: string;
  /** Recipe slots — all required. Submit only does max damage when
   *  EVERY slot is filled by a tile of the matching role. */
  recipe: RecipeSlot[];
  /** Hanzi keys of all tiles in this mission's pool. The Word objects
   *  are looked up via WORDS at runtime. */
  poolHanzi: string[];
};

// ─── Master word dictionary ────────────────────────────────────────
//
// Every tile in any mission MUST appear here. Roles drive both the
// pool coloring AND the recipe match in evaluate().

export const WORDS: Record<string, Word> = {
  // Subjects
  "我":   { hanzi: "我",   pinyin: "wǒ",       en: "I",        tier: 1, role: "subject" },
  "你":   { hanzi: "你",   pinyin: "nǐ",       en: "you",      tier: 1, role: "subject" },
  "他":   { hanzi: "他",   pinyin: "tā",       en: "he",       tier: 1, role: "subject" },
  "她":   { hanzi: "她",   pinyin: "tā",       en: "she",      tier: 1, role: "subject" },
  "我们": { hanzi: "我们", pinyin: "wǒmen",    en: "we",       tier: 1, role: "subject" },

  // Verbs (action / state)
  "喜欢": { hanzi: "喜欢", pinyin: "xǐhuān",   en: "like",     tier: 1, role: "verb" },
  "爱":   { hanzi: "爱",   pinyin: "ài",       en: "love",     tier: 1, role: "verb" },
  "是":   { hanzi: "是",   pinyin: "shì",      en: "am/is",    tier: 1, role: "verb" },
  "叫":   { hanzi: "叫",   pinyin: "jiào",     en: "called",   tier: 1, role: "verb" },
  "去":   { hanzi: "去",   pinyin: "qù",       en: "go",       tier: 1, role: "verb" },
  "要":   { hanzi: "要",   pinyin: "yào",      en: "want",     tier: 1, role: "verb" },
  "吃":   { hanzi: "吃",   pinyin: "chī",      en: "eat",      tier: 1, role: "verb" },
  "喝":   { hanzi: "喝",   pinyin: "hē",       en: "drink",    tier: 1, role: "verb" },
  "想":   { hanzi: "想",   pinyin: "xiǎng",    en: "want",     tier: 1, role: "verb" },
  "学":   { hanzi: "学",   pinyin: "xué",      en: "study",    tier: 1, role: "verb" },
  "做":   { hanzi: "做",   pinyin: "zuò",      en: "do",       tier: 1, role: "verb" },

  // Objects (things)
  "苹果": { hanzi: "苹果", pinyin: "píngguǒ",  en: "apple",    tier: 1, role: "object" },
  "茶":   { hanzi: "茶",   pinyin: "chá",      en: "tea",      tier: 1, role: "object" },
  "水":   { hanzi: "水",   pinyin: "shuǐ",     en: "water",    tier: 1, role: "object" },
  "饭":   { hanzi: "饭",   pinyin: "fàn",      en: "rice",     tier: 1, role: "object" },
  "米饭": { hanzi: "米饭", pinyin: "mǐfàn",    en: "rice",     tier: 1, role: "object" },
  "面条": { hanzi: "面条", pinyin: "miàntiáo", en: "noodles",  tier: 1, role: "object" },
  "包子": { hanzi: "包子", pinyin: "bāozi",    en: "baozi",    tier: 2, role: "object" },
  "饺子": { hanzi: "饺子", pinyin: "jiǎozi",   en: "dumplings",tier: 2, role: "object" },
  "汤":   { hanzi: "汤",   pinyin: "tāng",     en: "soup",     tier: 1, role: "object" },
  "朋友": { hanzi: "朋友", pinyin: "péngyou",  en: "friend",   tier: 1, role: "object" },
  "音乐": { hanzi: "音乐", pinyin: "yīnyuè",   en: "music",    tier: 2, role: "object" },
  "学生": { hanzi: "学生", pinyin: "xuéshēng", en: "student",  tier: 1, role: "object" },
  "老师": { hanzi: "老师", pinyin: "lǎoshī",   en: "teacher",  tier: 1, role: "object" },
  "中文": { hanzi: "中文", pinyin: "Zhōngwén", en: "Chinese",  tier: 1, role: "object" },
  "名字": { hanzi: "名字", pinyin: "míngzi",   en: "name",     tier: 1, role: "object" },

  // Places
  "学校": { hanzi: "学校", pinyin: "xuéxiào",  en: "school",   tier: 1, role: "place" },
  "家":   { hanzi: "家",   pinyin: "jiā",      en: "home",     tier: 1, role: "place" },
  "北京": { hanzi: "北京", pinyin: "Běijīng",  en: "Beijing",  tier: 1, role: "place" },
  "上海": { hanzi: "上海", pinyin: "Shànghǎi", en: "Shanghai", tier: 1, role: "place" },
  "公园": { hanzi: "公园", pinyin: "gōngyuán", en: "park",     tier: 2, role: "place" },
  "商店": { hanzi: "商店", pinyin: "shāngdiàn",en: "shop",     tier: 2, role: "place" },

  // Times
  "今天": { hanzi: "今天", pinyin: "jīntiān",  en: "today",    tier: 1, role: "time" },
  "明天": { hanzi: "明天", pinyin: "míngtiān", en: "tomorrow", tier: 1, role: "time" },
  "中午": { hanzi: "中午", pinyin: "zhōngwǔ",  en: "noon",     tier: 1, role: "time" },
  "今年": { hanzi: "今年", pinyin: "jīnnián",  en: "this year",tier: 2, role: "time" },

  // Modifiers (intensifier / negation / particle)
  "很":   { hanzi: "很",   pinyin: "hěn",      en: "very",     tier: 1, role: "modifier" },
  "不":   { hanzi: "不",   pinyin: "bù",       en: "not",      tier: 1, role: "modifier" },
  "也":   { hanzi: "也",   pinyin: "yě",       en: "also",     tier: 1, role: "modifier" },
  "的":   { hanzi: "的",   pinyin: "de",       en: "(possess)",tier: 1, role: "modifier" },
  "了":   { hanzi: "了",   pinyin: "le",       en: "(past)",   tier: 1, role: "modifier" },
  "都":   { hanzi: "都",   pinyin: "dōu",      en: "all",      tier: 1, role: "modifier" },

  // Connectors
  "和":   { hanzi: "和",   pinyin: "hé",       en: "and",      tier: 1, role: "connect" },
  "一起": { hanzi: "一起", pinyin: "yīqǐ",     en: "together", tier: 2, role: "connect" },
};

export function getWord(hanzi: string): Word | undefined {
  return WORDS[hanzi];
}

// ─── Missions ──────────────────────────────────────────────────────
//
// Each mission picks ~14 hanzi for its pool. The pool MUST cover every
// slot's role at least once, and SHOULD include 3-5 decoys (tiles with
// a role that doesn't match any slot) to make recipe identification a
// real puzzle.

// Missions are QUESTIONS — the player chains a sentence ANSWER on the
// grid. Recipe defines what role tiles the answer must contain.
// Per user "it's a question not a blank and complete".
export const MISSIONS: Mission[] = [
  {
    id: "like",
    prompt: "你 喜欢 什么？",
    promptEn: "What do you like?",
    recipe: [
      { role: "subject" },
      // Verb must MEAN "like / love" — otherwise 我学朋友 passes the
      // role check (verb-verb-object) and incorrectly counts as a
      // valid answer (user-reported bug).
      { role: "verb", allow: ["喜欢", "爱"] },
      { role: "object" },
    ],
    poolHanzi: [
      "我", "你",
      "喜欢", "爱",
      "苹果", "茶", "朋友", "学校", "音乐",
      "今天", "很", "和", "也",
    ],
  },

  {
    id: "introduce",
    prompt: "你 是 谁？",
    promptEn: "Who are you?",
    recipe: [
      { role: "subject" },
      // Identification verbs only.
      { role: "verb", allow: ["是", "叫"] },
      { role: "object" },
    ],
    poolHanzi: [
      "我", "你",
      "是", "叫",
      "学生", "老师", "中文", "名字",
      "去", "今天", "苹果", "和",
    ],
  },

  {
    id: "day",
    prompt: "你 去 哪里？",
    promptEn: "Where are you going?",
    recipe: [
      { role: "subject" },
      // Movement verbs only.
      { role: "verb", allow: ["去", "要"] },
      { role: "place" },
    ],
    poolHanzi: [
      "我", "你",
      "去", "要", "学",
      "学校", "家", "公园", "北京",
      "苹果", "和", "也", "很",
    ],
  },

  {
    id: "going",
    prompt: "你 想 去 哪儿？",
    promptEn: "Where do you want to go?",
    recipe: [
      { role: "subject" },
      // Intent / movement.
      { role: "verb", allow: ["去", "要", "想"] },
      { role: "place" },
    ],
    poolHanzi: [
      "我", "我们",
      "去", "要",
      "北京", "上海", "学校", "家", "公园", "商店",
      "今天", "和", "苹果", "学生",
    ],
  },

  {
    id: "lunch",
    prompt: "你 想 吃 什么？",
    promptEn: "What do you want to eat?",
    recipe: [
      { role: "subject" },
      // Eating / drinking / wanting only.
      { role: "verb", allow: ["吃", "喝", "想"] },
      { role: "object" },
    ],
    poolHanzi: [
      "我",
      "吃", "喝", "想",
      "米饭", "面条", "包子", "饺子", "茶", "水",
      "学校", "和", "很", "也",
    ],
  },
];

// ─── Enemies ───────────────────────────────────────────────────────

export type Enemy = {
  id: string;
  name: string;
  nameZh: string;
  seal: string;
  flavor: string;
  maxHp: number;
  accent: EnemyAccent;
  missions: string[];
};

export const ENEMIES: Enemy[] = [
  { id: "ink-spirit",      name: "Ink Spirit",       nameZh: "墨灵",   seal: "灵", flavor: "First brushstroke, first foe.",  maxHp: 80,  accent: "cinnabar", missions: ["like", "introduce"] },
  { id: "bamboo-guardian", name: "Bamboo Guardian",  nameZh: "竹守者", seal: "竹", flavor: "Patient as the green grove.",     maxHp: 130, accent: "jade",     missions: ["like", "day", "going"] },
  { id: "moon-rabbit",     name: "Moon Rabbit Sage", nameZh: "月兔仙", seal: "兔", flavor: "Counts mortar pestles, not minutes.", maxHp: 180, accent: "breeze", missions: ["day", "lunch", "going"] },
  { id: "dragon-scholar",  name: "Dragon Scholar",   nameZh: "龙学者", seal: "龙", flavor: "Has read every scroll. Twice.",   maxHp: 240, accent: "indigo",   missions: ["going", "introduce", "day", "lunch"] },
  { id: "jade-phoenix",    name: "Jade Phoenix",     nameZh: "玉凤",   seal: "凤", flavor: "Burns with quiet brilliance.",    maxHp: 320, accent: "plum",     missions: ["like", "day", "lunch", "going", "introduce"] },
];

// ─── Pool resolver ─────────────────────────────────────────────────

/** Resolve a mission's pool to actual Word objects, attaching a
 *  "decoy" role to tiles whose actual role isn't required by the
 *  recipe — OR whose role IS required but whose hanzi isn't in any
 *  slot's `allow` whitelist for that role. The second case is what
 *  visually demotes 学/吃/喝 in the "你喜欢什么" round so the player
 *  can SEE that those verbs aren't valid answers, not just discover
 *  it after chaining.
 *
 *  Decoys are visually muted and including them in your sentence
 *  costs damage. */
export function resolvePool(mission: Mission): Word[] {
  const requiredRoles = new Set(mission.recipe.map((s) => s.role));
  // For each role that appears in the recipe, build the union of all
  // its allow lists across slots. A role with NO `allow` on any slot
  // means "any tile of this role is fair game" (no constraint).
  const allowByRole: Map<Role, Set<string> | null> = new Map();
  for (const slot of mission.recipe) {
    const existing = allowByRole.get(slot.role);
    if (slot.allow) {
      if (existing === null) {
        // A previous slot of this role had no constraint → still none.
        continue;
      }
      const merged = existing ?? new Set<string>();
      for (const h of slot.allow) merged.add(h);
      allowByRole.set(slot.role, merged);
    } else {
      // No constraint on this slot → effectively no constraint for the role.
      allowByRole.set(slot.role, null);
    }
  }
  return mission.poolHanzi
    .map((h) => {
      const w = WORDS[h];
      if (!w) return null;
      // Role not required at all → decoy.
      if (!requiredRoles.has(w.role)) {
        return { ...w, role: "decoy" as Role };
      }
      // Role required but hanzi not allowed → decoy. Don't lie about
      // valid answers via tile colour.
      const allow = allowByRole.get(w.role);
      if (allow && !allow.has(w.hanzi)) {
        return { ...w, role: "decoy" as Role };
      }
      return w;
    })
    .filter((w): w is Word => w !== null);
}

// ─── Grid (Ratio Rumble drag-to-connect board) ─────────────────────

// 5 × 5 = 25 cells, ALL filled. Was 4×4 (user: "这 16 个词太少了").
// Earlier we punched 3 random null gaps in to give a "scattered"
// feel, but user later asked for the Ratio-Rumble look: "为什么它
// 有些空格都没有字啊？你就把它做成跟 Ratio Rumble 一模一样的格式".
// Solid 5×5 grid now — every cell carries a word.
export const GRID_COLS = 5;
export const GRID_ROWS = 5;
export const GRID_SIZE = GRID_COLS * GRID_ROWS; // 25 cells

// GAP_CELLS used to be 3 (intentional irregular layout). Now 0 —
// Ratio-Rumble-style full grid. Kept the constant + name so other
// code that walks it (chain validators, hint logic) doesn't need
// to special-case "no gaps".
const GAP_CELLS = 0;

/** Build the playing grid for a mission. Fills cells with the
 *  mission's pool, padding with additional decoy tiles drawn from the
 *  master dictionary if the pool is too small. A few random cells are
 *  reserved as null gaps so the board reads as irregular, not a
 *  perfect square. Returns a flat array in row-major order
 *  (index = row * GRID_COLS + col). */
export function buildGrid(mission: Mission): (Word | null)[] {
  const pool = resolvePool(mission);
  const requiredRoles = new Set(mission.recipe.map((s) => s.role));
  // Pad with extra unique decoy tiles from the master dictionary
  const used = new Set(pool.map((w) => w.hanzi));
  const padders: Word[] = Object.values(WORDS)
    .filter((w) => !used.has(w.hanzi))
    .map((w) =>
      requiredRoles.has(w.role) ? w : { ...w, role: "decoy" as Role },
    );
  const wordCount = Math.max(0, GRID_SIZE - GAP_CELLS);
  const padded = pool.concat(
    shuffle(padders).slice(0, Math.max(0, wordCount - pool.length)),
  );
  // Now build a 25-cell array with GAP_CELLS nulls sprinkled in
  // pseudo-random positions (avoiding the 4 corners — those nulls
  // would feel like a cropped board rather than an intentional gap).
  const words = shuffle(padded.slice(0, wordCount));
  const out: (Word | null)[] = new Array(GRID_SIZE).fill(null);
  // Candidate positions: any index that isn't a corner.
  const corners = new Set<number>([
    0,
    GRID_COLS - 1,
    GRID_SIZE - GRID_COLS,
    GRID_SIZE - 1,
  ]);
  const nonCorner = Array.from({ length: GRID_SIZE }, (_, i) => i).filter(
    (i) => !corners.has(i),
  );
  const gapPositions = new Set(shuffle(nonCorner).slice(0, GAP_CELLS));
  let wi = 0;
  for (let i = 0; i < GRID_SIZE; i++) {
    if (gapPositions.has(i)) {
      out[i] = null;
    } else {
      out[i] = words[wi++] ?? null;
    }
  }
  return out;
}

/** True if two grid indices are physical neighbours in the staggered
 *  Ratio-Rumble grid.
 *
 *  The grid is rendered with odd rows shifted +0.5 columns (CSS
 *  translateX) and ~6% vertical overlap. Under that layout each cell
 *  has 6 visual neighbours (hex/brick pattern), NOT 8 (king's move).
 *
 *  Earlier the function used 8-direction adjacency to fix "impossible
 *  to play" — but with the staggered render that let users connect
 *  tiles whose chain line visibly jumped PAST an intervening cell to
 *  reach a "further diagonal" neighbour. We now use proper offset-row
 *  hex adjacency:
 *
 *    Same row:                  cols differ by 1
 *    Adjacent row (dr = ±1):    from EVEN row r, valid cols are c and c+1
 *                               from ODD  row r, valid cols are c-1 and c
 *
 *  This still gives 6 neighbours per cell — plenty of path options
 *  for the random shuffle so we keep "always findable" while making
 *  the chain lines match what the user sees on screen. */
export function isAdjacent(a: number, b: number): boolean {
  if (a < 0 || b < 0) return false;
  const ra = Math.floor(a / GRID_COLS), ca = a % GRID_COLS;
  const rb = Math.floor(b / GRID_COLS), cb = b % GRID_COLS;
  const dr = ra - rb;
  const dc = cb - ca; // signed: positive means b is to the right of a
  if (dr === 0) return Math.abs(dc) === 1;
  if (Math.abs(dr) !== 1) return false;
  // Vertical neighbour rule keys off the row we're coming FROM (ra).
  // Even rows are not shifted, odd rows are shifted +0.5 in render.
  // So from an even row, the two cells directly below/above sit at
  // cols c and c+1 (rendered at x = c+0.5 and c+1.5, while our cell
  // sits at x = c+0.5 — wait, that's wrong. Re-think:
  //   even row cell c renders at x = c + 0.5
  //   odd  row cell c renders at x = c + 1.0
  // → from even row col c (x=c+0.5), nearest odd-row cells are at
  //   x = c (col c-1 of odd row) and x = c+1 (col c of odd row) —
  //   meaning the col c-1 and col c on the odd row, NOT c and c+1.
  // Correct mapping: from even row, vertical neighbours are at
  //   dc ∈ {-1, 0}  (cols c-1 and c).
  // From odd row, vertical neighbours are at
  //   dc ∈ {0, +1}  (cols c and c+1).
  const fromEven = ra % 2 === 0;
  return fromEven ? (dc === -1 || dc === 0) : (dc === 0 || dc === 1);
}

// ─── Evaluation ────────────────────────────────────────────────────

export type Quality = "miss" | "weak" | "fair" | "good" | "great" | "perfect";

/** Per-slot match status used by the UI. */
export type SlotResult = {
  slot: RecipeSlot;
  word: Word | null;
  /** Index into the player's sentence array, if filled. */
  idx: number;
};

export type Verdict = {
  damage: number;
  quality: Quality;
  slotResults: SlotResult[];
  /** Indices of tiles in the sentence that don't fit ANY slot
   *  (extras / decoys) — penalised. */
  extraIdxs: number[];
  /** True if every recipe slot has a matching tile. */
  recipeComplete: boolean;
  /** Short labels rendered under the damage burst. */
  reasons: string[];
  /** Combo gating — only true on a clean recipe fill. */
  goodHit: boolean;
};

export function evaluate(
  sentence: Word[],
  mission: Mission,
  combo: number,
): Verdict {
  if (sentence.length === 0) {
    return {
      damage: 0,
      quality: "miss",
      slotResults: mission.recipe.map((slot) => ({ slot, word: null, idx: -1 })),
      extraIdxs: [],
      recipeComplete: false,
      reasons: ["empty"],
      goodHit: false,
    };
  }

  // Match each recipe slot to the first not-yet-used sentence tile
  // whose role matches AND (if the slot has an `allow` whitelist)
  // whose hanzi is in that list. The hanzi check is what stops
  // "我学朋友" from satisfying the verb slot of "你喜欢什么" — even
  // though 学 is role=verb, it isn't 喜欢 / 爱 so the slot stays
  // unfilled and the chain reads as "weak", not a clean answer.
  const usedIdxs = new Set<number>();
  const slotResults: SlotResult[] = mission.recipe.map((slot) => {
    const idx = sentence.findIndex(
      (w, i) =>
        !usedIdxs.has(i) &&
        w.role === slot.role &&
        (!slot.allow || slot.allow.includes(w.hanzi)),
    );
    if (idx >= 0) {
      usedIdxs.add(idx);
      return { slot, word: sentence[idx], idx };
    }
    return { slot, word: null, idx: -1 };
  });

  const filledSlots = slotResults.filter((s) => s.word !== null).length;
  const recipeComplete = filledSlots === mission.recipe.length;
  const extraIdxs = sentence.map((_, i) => i).filter((i) => !usedIdxs.has(i));

  const reasons: string[] = [];
  let base = 0;
  let quality: Quality = "miss";

  if (recipeComplete) {
    // Damage halved across the board — user "damage is too high".
    // Old: 18 per slot, 5/10 HSK bonus, -5 extras. New: 9 per slot,
    // 3/5 HSK bonus, -3 extras. Battles now take ~3-5 hits to clear
    // the early foes, ~6-10 for the late ones, instead of 1-2 shots.
    base = filledSlots * 9;
    quality = "great";
    reasons.push("recipe ✓");

    let tierBonus = 0;
    slotResults.forEach((s) => {
      if (!s.word) return;
      if (s.word.tier === 2) tierBonus += 3;
      else if (s.word.tier === 3) tierBonus += 5;
    });
    if (tierBonus > 0) {
      base += tierBonus;
      reasons.push(`+${tierBonus} HSK`);
    }

    if (extraIdxs.length > 0) {
      base = Math.max(9, base - extraIdxs.length * 3);
      reasons.push(`−${extraIdxs.length} extra`);
    } else {
      quality = "perfect";
      reasons.push("clean");
    }
  } else if (filledSlots > 0) {
    // Partial fill — small damage, doesn't grow combo
    base = filledSlots * 3;
    quality = "weak";
    reasons.push(`${filledSlots}/${mission.recipe.length} slots`);
  }

  // Combo
  const mult = comboMultiplier(combo);
  if (mult > 1) reasons.push(`combo ×${mult}`);
  const damage = Math.round(base * mult);

  return {
    damage,
    quality,
    slotResults,
    extraIdxs,
    recipeComplete,
    reasons,
    goodHit: recipeComplete,
  };
}

export function comboMultiplier(combo: number): number {
  if (combo >= 5) return 3;
  if (combo >= 3) return 2;
  if (combo >= 2) return 1.5;
  return 1;
}

// ─── Helpers ───────────────────────────────────────────────────────

export function shuffle<T>(arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Find a tile on the grid that matches an unfilled recipe slot —
 *  Hint power-up. Searches the grid (skipping consumed nulls) and
 *  returns a flat grid index, or null if nothing matches. */
export function findHintIdx(
  grid: (Word | null)[],
  mission: Mission,
  chain: number[],
): number | null {
  const usedIdxs = new Set(chain);
  const chainWords = chain.map((i) => grid[i]).filter((w): w is Word => w !== null);
  const filledRoles = new Set(chainWords.map((w) => w.role));
  for (const slot of mission.recipe) {
    if (filledRoles.has(slot.role)) continue;
    const idx = grid.findIndex((w, i) => w !== null && w.role === slot.role && !usedIdxs.has(i));
    if (idx >= 0) return idx;
  }
  return null;
}

/** Replace every decoy cell with null — Defuse power-up. The grid
 *  gets gaps where decoys were, making clean paths easier. */
export function defuseGrid(grid: (Word | null)[]): (Word | null)[] {
  return grid.map((w) => (w && w.role === "decoy" ? null : w));
}

export function accentVars(accent: EnemyAccent): { base: string; soft: string; deep: string } {
  switch (accent) {
    case "cinnabar": return { base: "var(--cinnabar)",    soft: "var(--cinnabar-soft)", deep: "var(--cinnabar-deep)" };
    case "jade":     return { base: "var(--jade)",        soft: "var(--jade-soft)",     deep: "var(--jade-deep)" };
    case "breeze":   return { base: "var(--breeze)",      soft: "var(--breeze-soft)",   deep: "var(--breeze-deep)" };
    case "plum":     return { base: "var(--plum)",        soft: "var(--plum-soft)",     deep: "var(--plum-deep)" };
    case "honey":    return { base: "var(--cinnabar)",    soft: "var(--cinnabar-soft)", deep: "var(--cinnabar-deep)" };
    case "indigo":   return { base: "var(--breeze-deep)", soft: "var(--breeze-soft)",   deep: "var(--breeze-deep)" };
  }
}

// ─── Economy ───────────────────────────────────────────────────────

export const PLAYER_MAX_HP = 100;
export const STARTING_COINS = 10;
export const ENEMY_DEFEAT_REWARD = 10;

export function playerHpLoss(verdict: Verdict): number {
  if (verdict.quality === "miss") return 12;
  if (verdict.quality === "weak") return 5;
  return 0;
}

export function coinsEarned(verdict: Verdict): number {
  switch (verdict.quality) {
    case "perfect": return 2;
    case "great":   return 1;
    default:        return 0;
  }
}

export type PowerUp = "shuffle" | "damage" | "heal" | "defuse" | "hint";

export const POWERUP_COST: Record<PowerUp, number> = {
  shuffle: 0,
  hint:    0,
  damage:  2,
  heal:    2,
  defuse:  4,
};
