// A small rotating pool of Chinese gifts — proverbs, idioms, poem fragments,
// folk sayings. One picked per day, stable for that day, never the same two
// days in a row. This is the calm-brand "variable reward" — no streak, no
// loss aversion, just "what is it today?"

export type Gift = {
  kind: "proverb" | "idiom" | "poem" | "saying";
  hanzi: string;
  pinyin: string;
  english: string;
  note?: string; // a tiny one-line context
  hsk?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9; // for course-level curation
};

export const GIFTS: Gift[] = [
  // 成语 idioms (HSK 3-5)
  {
    kind: "idiom",
    hanzi: "慢工出细活",
    pinyin: "màn gōng chū xì huó",
    english: "Slow work produces fine results.",
    note: "Ink's namesake. Take your time.",
  },
  {
    kind: "idiom",
    hanzi: "活到老，学到老",
    pinyin: "huó dào lǎo, xué dào lǎo",
    english: "Live until old, learn until old.",
    note: "Learning has no finish line.",
  },
  {
    kind: "idiom",
    hanzi: "一步一个脚印",
    pinyin: "yí bù yí gè jiǎo yìn",
    english: "One step, one footprint.",
    note: "Don't skip ahead. The ground remembers you.",
  },
  {
    kind: "idiom",
    hanzi: "百闻不如一见",
    pinyin: "bǎi wén bù rú yí jiàn",
    english: "A hundred hearings aren't worth one seeing.",
  },
  {
    kind: "idiom",
    hanzi: "千里之行，始于足下",
    pinyin: "qiān lǐ zhī xíng, shǐ yú zú xià",
    english: "A journey of a thousand li begins beneath your feet.",
    note: "— 老子 Laozi",
  },
  {
    kind: "idiom",
    hanzi: "熟能生巧",
    pinyin: "shú néng shēng qiǎo",
    english: "Practice makes perfect.",
  },
  {
    kind: "idiom",
    hanzi: "三思而后行",
    pinyin: "sān sī ér hòu xíng",
    english: "Think three times, then act.",
  },
  {
    kind: "idiom",
    hanzi: "学而时习之",
    pinyin: "xué ér shí xí zhī",
    english: "Learn, then practice in due season.",
    note: "— 论语 Analects, opening line.",
  },

  // 俗语 sayings
  {
    kind: "saying",
    hanzi: "心急吃不了热豆腐",
    pinyin: "xīn jí chī bu liǎo rè dòu fu",
    english: "An impatient heart can't eat hot tofu.",
    note: "You'll burn yourself.",
  },
  {
    kind: "saying",
    hanzi: "好事多磨",
    pinyin: "hǎo shì duō mó",
    english: "Good things take time.",
  },
  {
    kind: "saying",
    hanzi: "今日事，今日毕",
    pinyin: "jīn rì shì, jīn rì bì",
    english: "Today's task, finished today.",
  },
  {
    kind: "saying",
    hanzi: "万事开头难",
    pinyin: "wàn shì kāi tóu nán",
    english: "All beginnings are hard.",
  },

  // 古诗 classical poetry fragments
  {
    kind: "poem",
    hanzi: "床前明月光，疑是地上霜。",
    pinyin: "chuáng qián míng yuè guāng, yí shì dì shàng shuāng",
    english: "Before my bed, the moon shines bright — I thought it was frost on the ground.",
    note: "— 李白《静夜思》Li Bai",
  },
  {
    kind: "poem",
    hanzi: "举头望明月，低头思故乡。",
    pinyin: "jǔ tóu wàng míng yuè, dī tóu sī gù xiāng",
    english: "I lift my head to gaze at the moon, lower it to think of home.",
    note: "— 李白《静夜思》Li Bai",
  },
  {
    kind: "poem",
    hanzi: "春眠不觉晓，处处闻啼鸟。",
    pinyin: "chūn mián bù jué xiǎo, chù chù wén tí niǎo",
    english: "Spring sleep doesn't notice dawn — everywhere, birds sing.",
    note: "— 孟浩然《春晓》Meng Haoran",
  },
  {
    kind: "poem",
    hanzi: "海内存知己，天涯若比邻。",
    pinyin: "hǎi nèi cún zhī jǐ, tiān yá ruò bǐ lín",
    english: "If you have a true friend in the world, the ends of the earth are next door.",
    note: "— 王勃 Wang Bo",
  },
  {
    kind: "poem",
    hanzi: "野火烧不尽，春风吹又生。",
    pinyin: "yě huǒ shāo bù jìn, chūn fēng chuī yòu shēng",
    english: "Wildfire cannot consume them — spring wind blows, and they grow again.",
    note: "— 白居易《赋得古原草送别》Bai Juyi",
  },

  // 谚语 proverbs
  {
    kind: "proverb",
    hanzi: "一日不见，如隔三秋",
    pinyin: "yí rì bú jiàn, rú gé sān qiū",
    english: "One day apart feels like three autumns.",
  },
  {
    kind: "proverb",
    hanzi: "饭后百步走，活到九十九",
    pinyin: "fàn hòu bǎi bù zǒu, huó dào jiǔ shí jiǔ",
    english: "Walk a hundred steps after dinner, live to ninety-nine.",
  },
  {
    kind: "proverb",
    hanzi: "笑一笑，十年少",
    pinyin: "xiào yí xiào, shí nián shào",
    english: "Smile once, look ten years younger.",
  },
];

const KIND_LABEL: Record<Gift["kind"], { zh: string; en: string }> = {
  idiom: { zh: "成语", en: "Idiom" },
  saying: { zh: "俗语", en: "Saying" },
  poem: { zh: "古诗", en: "Poem" },
  proverb: { zh: "谚语", en: "Proverb" },
};

export function giftKindLabel(k: Gift["kind"]) {
  return KIND_LABEL[k];
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Pick today's gift deterministically — same gift all day, different next day. */
export function pickGiftForDay(day: string): Gift {
  return GIFTS[hash(day) % GIFTS.length];
}

// ----- Course-level curation -----
//
// For each HSK level (1-9), we curate which gifts are appropriate. Indices
// point into GIFTS. Hand-picked: lower HSK gets shorter idioms/sayings
// using simpler characters; higher HSK gets longer poems and richer proverbs.

const HSK_GIFT_INDICES: Record<number, number[]> = {
  1: [1, 5, 10, 11, 18],                // very short / common words
  2: [0, 2, 5, 8, 9, 10, 11, 18, 19],
  3: [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 17, 18, 19],
  4: [0, 1, 2, 3, 4, 6, 7, 12, 13, 14, 15, 16, 17, 19],
  5: [3, 4, 7, 12, 13, 14, 15, 16, 17],
  6: [4, 7, 14, 15, 16],
  7: [4, 14, 15, 16],
  8: [15, 16],
  9: [15, 16],
};

/** Curated gifts for a given HSK level. */
export function giftsForHsk(level: number): Gift[] {
  const indices = HSK_GIFT_INDICES[level] ?? [];
  return indices.map((i) => GIFTS[i]).filter(Boolean);
}

/** Curated "wisdom of the day" for an HSK level — stable, rotates by day. */
export function pickGiftForHskDay(level: number, day: string): Gift | null {
  const pool = giftsForHsk(level);
  if (pool.length === 0) return null;
  return pool[hash(`${level}:${day}`) % pool.length];
}
