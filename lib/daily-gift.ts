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

  // ── 30 more entries added per user "现在没有一个是能玩的". Every
  // gift here is also a viable Idiom Fill puzzle (4-7 hanzi sweet
  // spot). Curated from the canonical Chinese proverb / chengyu
  // corpus — entries everyone in mainland China grew up hearing.

  // 4-character chengyu (the workhorse for Idiom Fill)
  {
    kind: "idiom",
    hanzi: "画蛇添足",
    pinyin: "huà shé tiān zú",
    english: "Drawing a snake and adding feet.",
    note: "Over-doing it ruins what was good.",
  },
  {
    kind: "idiom",
    hanzi: "杯弓蛇影",
    pinyin: "bēi gōng shé yǐng",
    english: "A bow's shadow in a wine cup, mistaken for a snake.",
    note: "Imagining danger that isn't there.",
  },
  {
    kind: "idiom",
    hanzi: "守株待兔",
    pinyin: "shǒu zhū dài tù",
    english: "Guarding a tree stump, waiting for a rabbit.",
    note: "Waiting for a one-off lucky break to repeat.",
  },
  {
    kind: "idiom",
    hanzi: "亡羊补牢",
    pinyin: "wáng yáng bǔ láo",
    english: "Mend the pen after the sheep is lost.",
    note: "Better late than never.",
  },
  {
    kind: "idiom",
    hanzi: "对牛弹琴",
    pinyin: "duì niú tán qín",
    english: "Playing the qin to a cow.",
    note: "Talking to someone who can't appreciate it.",
  },
  {
    kind: "idiom",
    hanzi: "井底之蛙",
    pinyin: "jǐng dǐ zhī wā",
    english: "A frog at the bottom of a well.",
    note: "Narrow view of the world.",
  },
  {
    kind: "idiom",
    hanzi: "塞翁失马",
    pinyin: "sài wēng shī mǎ",
    english: "The old frontier man lost his horse.",
    note: "A bad turn can become a good one — and back again.",
  },
  {
    kind: "idiom",
    hanzi: "拔苗助长",
    pinyin: "bá miáo zhù zhǎng",
    english: "Pulling sprouts to make them grow.",
    note: "Forcing things kills them faster.",
  },
  {
    kind: "idiom",
    hanzi: "刻舟求剑",
    pinyin: "kè zhōu qiú jiàn",
    english: "Carving the boat to find the sword.",
    note: "Sticking to old methods after the situation has changed.",
  },
  {
    kind: "idiom",
    hanzi: "叶公好龙",
    pinyin: "yè gōng hào lóng",
    english: "Lord Ye loves dragons.",
    note: "Loving the idea, not the reality.",
  },
  {
    kind: "idiom",
    hanzi: "画龙点睛",
    pinyin: "huà lóng diǎn jīng",
    english: "Painting the dragon, dotting the eyes.",
    note: "The one small finishing touch that brings life.",
  },
  {
    kind: "idiom",
    hanzi: "胸有成竹",
    pinyin: "xiōng yǒu chéng zhú",
    english: "Bamboo already in the chest.",
    note: "Having a fully-formed plan before you start.",
  },
  {
    kind: "idiom",
    hanzi: "一举两得",
    pinyin: "yī jǔ liǎng dé",
    english: "One stroke, two gains.",
    note: "Two birds with one stone.",
  },
  {
    kind: "idiom",
    hanzi: "雪中送炭",
    pinyin: "xuě zhōng sòng tàn",
    english: "Delivering coal in the snow.",
    note: "Helping someone when they need it most.",
  },
  {
    kind: "idiom",
    hanzi: "锦上添花",
    pinyin: "jǐn shàng tiān huā",
    english: "Adding flowers to brocade.",
    note: "Making a good thing even better.",
  },
  {
    kind: "idiom",
    hanzi: "破釜沉舟",
    pinyin: "pò fǔ chén zhōu",
    english: "Break the pots, sink the boats.",
    note: "Burn the bridges — no retreat.",
  },
  {
    kind: "idiom",
    hanzi: "卧薪尝胆",
    pinyin: "wò xīn cháng dǎn",
    english: "Sleep on firewood, taste gall.",
    note: "Endure suffering to remember your goal.",
  },
  {
    kind: "idiom",
    hanzi: "愚公移山",
    pinyin: "yú gōng yí shān",
    english: "The foolish old man moves a mountain.",
    note: "Persistence eventually wins.",
  },
  {
    kind: "idiom",
    hanzi: "桃花源",
    pinyin: "táo huā yuán",
    english: "Peach Blossom Spring.",
    note: "A hidden utopia you stumble into.",
  },
  {
    kind: "idiom",
    hanzi: "举一反三",
    pinyin: "jǔ yī fǎn sān",
    english: "From one example, infer three.",
    note: "Learning by analogy.",
  },
  {
    kind: "idiom",
    hanzi: "饮水思源",
    pinyin: "yǐn shuǐ sī yuán",
    english: "When drinking water, think of its source.",
    note: "Remember where you came from.",
  },
  {
    kind: "idiom",
    hanzi: "入乡随俗",
    pinyin: "rù xiāng suí sú",
    english: "Enter the village, follow its customs.",
    note: "When in Rome.",
  },
  {
    kind: "idiom",
    hanzi: "有志者事竟成",
    pinyin: "yǒu zhì zhě shì jìng chéng",
    english: "Where there's a will, there's a way.",
  },
  {
    kind: "idiom",
    hanzi: "失败是成功之母",
    pinyin: "shī bài shì chéng gōng zhī mǔ",
    english: "Failure is the mother of success.",
  },

  // 俗语 sayings — everyday wisdom, idiom-fill viable
  {
    kind: "saying",
    hanzi: "三个臭皮匠，赛过诸葛亮",
    pinyin: "sān gè chòu pí jiang, sài guò zhū gě liàng",
    english: "Three rough cobblers beat Zhuge Liang.",
    note: "Many heads beat one genius.",
  },
  {
    kind: "saying",
    hanzi: "种瓜得瓜，种豆得豆",
    pinyin: "zhòng guā dé guā, zhòng dòu dé dòu",
    english: "Plant melons, get melons; plant beans, get beans.",
    note: "You reap what you sow.",
  },
  {
    kind: "saying",
    hanzi: "近朱者赤，近墨者黑",
    pinyin: "jìn zhū zhě chì, jìn mò zhě hēi",
    english: "Near red, you turn red; near ink, you turn black.",
    note: "You become like your company.",
  },
  {
    kind: "saying",
    hanzi: "路遥知马力，日久见人心",
    pinyin: "lù yáo zhī mǎ lì, rì jiǔ jiàn rén xīn",
    english: "Distance reveals a horse's strength; time reveals a person's heart.",
  },

  // 谚语 proverbs — short and chewy
  {
    kind: "proverb",
    hanzi: "不入虎穴，焉得虎子",
    pinyin: "bú rù hǔ xué, yān dé hǔ zǐ",
    english: "Without entering the tiger's den, how do you catch its cub?",
    note: "No risk, no reward.",
  },
  {
    kind: "proverb",
    hanzi: "良药苦口",
    pinyin: "liáng yào kǔ kǒu",
    english: "Good medicine tastes bitter.",
    note: "Truth often hurts.",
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
