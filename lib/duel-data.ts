// Idiom dataset for the 接龙 duel feature. Idioms are traditional Chinese
// 成语 dating back centuries — public domain. English glosses are original
// short descriptions written for this app.
//
// Difficulty bands:
//   1  Everyday — every Chinese speaker knows these on sight.
//   2  Common — slightly literary but widely used in writing & speech.
//   3  Intermediate — historical / classical references, still common in essays.
//   4  Advanced — literary register, common in formal/literary writing.
//   5  Rare — many native speakers would pause; news editorials & old texts.

export type Idiom = {
  hanzi: string; // 4 chars
  pinyin: string;
  meaning: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
};

export const IDIOMS: Idiom[] = [
  // ===== Difficulty 1 — everyday =====
  { hanzi: "画蛇添足", pinyin: "huà shé tiān zú", meaning: "draw legs on a snake — overdoing it", difficulty: 1 },
  { hanzi: "守株待兔", pinyin: "shǒu zhū dài tù", meaning: "wait by a tree for a rabbit — banking on luck", difficulty: 1 },
  { hanzi: "亡羊补牢", pinyin: "wáng yáng bǔ láo", meaning: "mend the fence after losing sheep — better late than never", difficulty: 1 },
  { hanzi: "对牛弹琴", pinyin: "duì niú tán qín", meaning: "play music to a cow — wasted on the wrong audience", difficulty: 1 },
  { hanzi: "井底之蛙", pinyin: "jǐng dǐ zhī wā", meaning: "frog in a well — narrow worldview", difficulty: 1 },
  { hanzi: "愚公移山", pinyin: "yú gōng yí shān", meaning: "old man moves the mountains — patient persistence", difficulty: 1 },
  { hanzi: "画龙点睛", pinyin: "huà lóng diǎn jīng", meaning: "dot the dragon's eyes — the finishing touch", difficulty: 1 },
  { hanzi: "锦上添花", pinyin: "jǐn shàng tiān huā", meaning: "flowers on brocade — make good better", difficulty: 1 },
  { hanzi: "雪中送炭", pinyin: "xuě zhōng sòng tàn", meaning: "send coal in the snow — help when truly needed", difficulty: 1 },
  { hanzi: "马到成功", pinyin: "mǎ dào chéng gōng", meaning: "the horse arrives, success — instant victory", difficulty: 1 },
  { hanzi: "一举两得", pinyin: "yī jǔ liǎng dé", meaning: "two birds, one stone", difficulty: 1 },
  { hanzi: "半信半疑", pinyin: "bàn xìn bàn yí", meaning: "half believing, half doubting", difficulty: 1 },
  { hanzi: "自言自语", pinyin: "zì yán zì yǔ", meaning: "muttering to oneself", difficulty: 1 },
  { hanzi: "一心一意", pinyin: "yī xīn yī yì", meaning: "wholeheartedly, focused", difficulty: 1 },
  { hanzi: "全力以赴", pinyin: "quán lì yǐ fù", meaning: "give it everything you have", difficulty: 1 },
  { hanzi: "千变万化", pinyin: "qiān biàn wàn huà", meaning: "ever-shifting, countless changes", difficulty: 1 },
  { hanzi: "五颜六色", pinyin: "wǔ yán liù sè", meaning: "every color of the rainbow", difficulty: 1 },
  { hanzi: "不知不觉", pinyin: "bù zhī bù jué", meaning: "without realizing it", difficulty: 1 },
  { hanzi: "各种各样", pinyin: "gè zhǒng gè yàng", meaning: "all sorts, various", difficulty: 1 },
  { hanzi: "大同小异", pinyin: "dà tóng xiǎo yì", meaning: "largely the same, small differences", difficulty: 1 },

  // ===== Difficulty 2 — common =====
  { hanzi: "刻舟求剑", pinyin: "kè zhōu qiú jiàn", meaning: "carve the boat to find a sword — rigid thinking", difficulty: 2 },
  { hanzi: "杯弓蛇影", pinyin: "bēi gōng shé yǐng", meaning: "a bow's shadow as a snake — needless fear", difficulty: 2 },
  { hanzi: "狐假虎威", pinyin: "hú jiǎ hǔ wēi", meaning: "fox borrows the tiger's might — bullying by proxy", difficulty: 2 },
  { hanzi: "杀鸡儆猴", pinyin: "shā jī jǐng hóu", meaning: "kill a chicken to warn the monkeys — make an example", difficulty: 2 },
  { hanzi: "塞翁失马", pinyin: "sài wēng shī mǎ", meaning: "old man loses a horse — blessing in disguise", difficulty: 2 },
  { hanzi: "一鸣惊人", pinyin: "yī míng jīng rén", meaning: "one cry, startle all — sudden brilliance", difficulty: 2 },
  { hanzi: "三人成虎", pinyin: "sān rén chéng hǔ", meaning: "three voices make a tiger — rumor becomes truth", difficulty: 2 },
  { hanzi: "南辕北辙", pinyin: "nán yuán běi zhé", meaning: "shafts south, tracks north — going the wrong way", difficulty: 2 },
  { hanzi: "拔苗助长", pinyin: "bá miáo zhù zhǎng", meaning: "yank the seedlings — counterproductive haste", difficulty: 2 },
  { hanzi: "掩耳盗铃", pinyin: "yǎn ěr dào líng", meaning: "cover ears, steal a bell — fool only yourself", difficulty: 2 },
  { hanzi: "破釜沉舟", pinyin: "pò fǔ chén zhōu", meaning: "smash pots, sink boats — no retreat", difficulty: 2 },
  { hanzi: "胸有成竹", pinyin: "xiōng yǒu chéng zhú", meaning: "bamboo already in the chest — ready before starting", difficulty: 2 },
  { hanzi: "一帆风顺", pinyin: "yī fán fēng shùn", meaning: "smooth sailing all the way", difficulty: 2 },
  { hanzi: "半途而废", pinyin: "bàn tú ér fèi", meaning: "give up halfway", difficulty: 2 },
  { hanzi: "朝三暮四", pinyin: "zhāo sān mù sì", meaning: "three at dawn, four at dusk — fickle change of heart", difficulty: 2 },
  { hanzi: "自相矛盾", pinyin: "zì xiāng máo dùn", meaning: "spear vs. shield — contradicting oneself", difficulty: 2 },
  { hanzi: "心旷神怡", pinyin: "xīn kuàng shén yí", meaning: "heart open, spirit at ease", difficulty: 2 },
  { hanzi: "一丝不苟", pinyin: "yī sī bù gǒu", meaning: "meticulous, no shortcuts", difficulty: 2 },
  { hanzi: "持之以恒", pinyin: "chí zhī yǐ héng", meaning: "keep at it patiently", difficulty: 2 },
  { hanzi: "望梅止渴", pinyin: "wàng méi zhǐ kě", meaning: "see plums, quench thirst — comfort from hope alone", difficulty: 2 },
  { hanzi: "杯水车薪", pinyin: "bēi shuǐ chē xīn", meaning: "a cup of water for a cartload of fire — token effort", difficulty: 2 },
  { hanzi: "锲而不舍", pinyin: "qiè ér bù shě", meaning: "chip away, never stop — perseverance", difficulty: 2 },

  // ===== Difficulty 3 — intermediate-literary =====
  { hanzi: "卧薪尝胆", pinyin: "wò xīn cháng dǎn", meaning: "sleep on sticks, taste gall — disciplined revenge prep", difficulty: 3 },
  { hanzi: "叶公好龙", pinyin: "yè gōng hào lóng", meaning: "Lord Ye loves dragons — fake admiration", difficulty: 3 },
  { hanzi: "买椟还珠", pinyin: "mǎi dú huán zhū", meaning: "buy the box, return the pearl — value the wrong thing", difficulty: 3 },
  { hanzi: "鹬蚌相争", pinyin: "yù bàng xiāng zhēng", meaning: "snipe and clam fight — third party gains", difficulty: 3 },
  { hanzi: "螳螂捕蝉", pinyin: "táng láng bǔ chán", meaning: "mantis after the cicada — danger from behind", difficulty: 3 },
  { hanzi: "投鼠忌器", pinyin: "tóu shǔ jì qì", meaning: "throw at the rat, mind the vase — restrained by collateral", difficulty: 3 },
  { hanzi: "完璧归赵", pinyin: "wán bì guī zhào", meaning: "return the jade intact — honor preserved", difficulty: 3 },
  { hanzi: "负荆请罪", pinyin: "fù jīng qǐng zuì", meaning: "carry the rod, beg pardon — humble apology", difficulty: 3 },
  { hanzi: "闻鸡起舞", pinyin: "wén jī qǐ wǔ", meaning: "rise at the rooster's call — diligent self-training", difficulty: 3 },
  { hanzi: "凿壁偷光", pinyin: "záo bì tōu guāng", meaning: "drill the wall for light — study against the odds", difficulty: 3 },
  { hanzi: "唇亡齿寒", pinyin: "chún wáng chǐ hán", meaning: "lips gone, teeth cold — shared fate", difficulty: 3 },
  { hanzi: "草木皆兵", pinyin: "cǎo mù jiē bīng", meaning: "every bush a soldier — paranoia everywhere", difficulty: 3 },
  { hanzi: "风声鹤唳", pinyin: "fēng shēng hè lì", meaning: "wind and crane cries — panic at every sound", difficulty: 3 },
  { hanzi: "四面楚歌", pinyin: "sì miàn chǔ gē", meaning: "Chu songs on all sides — besieged everywhere", difficulty: 3 },
  { hanzi: "釜底抽薪", pinyin: "fǔ dǐ chōu xīn", meaning: "pull firewood from under the pot — kill the root cause", difficulty: 3 },
  { hanzi: "千钧一发", pinyin: "qiān jūn yī fà", meaning: "a thousand pounds on one hair — a hair's breadth from disaster", difficulty: 3 },

  // ===== Difficulty 4 — advanced literary =====
  { hanzi: "沧海桑田", pinyin: "cāng hǎi sāng tián", meaning: "seas turn to mulberry fields — vast change over time", difficulty: 4 },
  { hanzi: "怒发冲冠", pinyin: "nù fà chōng guān", meaning: "hair raises the cap — fury that lifts you off the ground", difficulty: 4 },
  { hanzi: "含辛茹苦", pinyin: "hán xīn rú kǔ", meaning: "swallow bitterness — endure hardship for someone", difficulty: 4 },
  { hanzi: "跋山涉水", pinyin: "bá shān shè shuǐ", meaning: "over hills and through waters — a hard journey", difficulty: 4 },
  { hanzi: "励精图治", pinyin: "lì jīng tú zhì", meaning: "sharpen the mind to govern well — diligent leadership", difficulty: 4 },
  { hanzi: "一蹶不振", pinyin: "yī jué bù zhèn", meaning: "one stumble, never rise — broken by a single setback", difficulty: 4 },
  { hanzi: "见微知著", pinyin: "jiàn wēi zhī zhù", meaning: "read the small for the large — sense the trend early", difficulty: 4 },
  { hanzi: "望尘莫及", pinyin: "wàng chén mò jí", meaning: "see the dust, can't catch up — left far behind", difficulty: 4 },
  { hanzi: "风雨同舟", pinyin: "fēng yǔ tóng zhōu", meaning: "same boat through storms — shared adversity", difficulty: 4 },
  { hanzi: "同舟共济", pinyin: "tóng zhōu gòng jì", meaning: "row together to cross — pull together in trouble", difficulty: 4 },
  { hanzi: "凤毛麟角", pinyin: "fèng máo lín jiǎo", meaning: "phoenix feather, unicorn horn — exceedingly rare", difficulty: 4 },
  { hanzi: "醍醐灌顶", pinyin: "tí hú guàn dǐng", meaning: "pure cream poured on the head — sudden clarity", difficulty: 4 },
  { hanzi: "韬光养晦", pinyin: "tāo guāng yǎng huì", meaning: "sheathe brilliance, bide time — strategic patience", difficulty: 4 },

  // ===== Difficulty 5 — rare, native-challenging =====
  { hanzi: "罄竹难书", pinyin: "qìng zhú nán shū", meaning: "even all the bamboo can't record it — too many crimes to list", difficulty: 5 },
  { hanzi: "沆瀣一气", pinyin: "hàng xiè yī qì", meaning: "of one foul air — colluding in wrongdoing", difficulty: 5 },
  { hanzi: "鞭辟入里", pinyin: "biān pì rù lǐ", meaning: "lash to the bone — penetrating analysis", difficulty: 5 },
  { hanzi: "韦编三绝", pinyin: "wéi biān sān jué", meaning: "reading wears the leather binding through three times — devoted study", difficulty: 5 },
  { hanzi: "鸡鸣狗盗", pinyin: "jī míng gǒu dào", meaning: "rooster cries, dog steals — petty tricks, lowly means", difficulty: 5 },
  { hanzi: "嗟来之食", pinyin: "jiē lái zhī shí", meaning: "food given with contempt — alms one refuses to take", difficulty: 5 },
  { hanzi: "黔驴技穷", pinyin: "qián lǘ jì qióng", meaning: "the Guizhou donkey runs out of tricks", difficulty: 5 },
  { hanzi: "涸辙之鲋", pinyin: "hé zhé zhī fù", meaning: "a fish in a drying rut — desperate, dying for any help", difficulty: 5 },
  { hanzi: "鞠躬尽瘁", pinyin: "jū gōng jìn cuì", meaning: "bow until exhausted — give the last of yourself in duty", difficulty: 5 },
  { hanzi: "焚膏继晷", pinyin: "fén gāo jì guǐ", meaning: "burn the lamp to extend the day — work tirelessly into night", difficulty: 5 },
  { hanzi: "觥筹交错", pinyin: "gōng chóu jiāo cuò", meaning: "wine cups and tallies crisscrossing — lively banquet", difficulty: 5 },
  { hanzi: "朝令夕改", pinyin: "zhāo lìng xī gǎi", meaning: "morning's order, evening's revision — chaotic policy", difficulty: 5 },
  { hanzi: "暗度陈仓", pinyin: "àn dù chén cāng", meaning: "covert march on Chencang — a feint masking the real move", difficulty: 5 },
  { hanzi: "退避三舍", pinyin: "tuì bì sān shè", meaning: "withdraw three day-marches — yield far to keep a promise", difficulty: 5 },
  { hanzi: "朝秦暮楚", pinyin: "zhāo qín mù chǔ", meaning: "Qin in the morning, Chu by night — opportunistic loyalty", difficulty: 5 },
];

export function splitIdiom(i: Idiom): { first: string; last: string } {
  return { first: i.hanzi.slice(0, 2), last: i.hanzi.slice(2, 4) };
}

export function findIdiomByFirst(first: string): Idiom | undefined {
  return IDIOMS.find((i) => i.hanzi.startsWith(first));
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Tier (0..5) → 5-band difficulty distribution. Bronze sees only easy ones;
// Ink lands mostly on rare 4/5 idioms.
const TIER_WEIGHTS: Record<number, Record<1 | 2 | 3 | 4 | 5, number>> = {
  0: { 1: 0.75, 2: 0.25, 3: 0.0, 4: 0.0, 5: 0.0 },
  1: { 1: 0.55, 2: 0.40, 3: 0.05, 4: 0.0, 5: 0.0 },
  2: { 1: 0.30, 2: 0.45, 3: 0.20, 4: 0.05, 5: 0.0 },
  3: { 1: 0.10, 2: 0.35, 3: 0.40, 4: 0.13, 5: 0.02 },
  4: { 1: 0.00, 2: 0.15, 3: 0.40, 4: 0.35, 5: 0.10 },
  5: { 1: 0.00, 2: 0.05, 3: 0.25, 4: 0.40, 5: 0.30 },
};

/**
 * Pick `n` idioms for one match, weighted by tier. Higher tier → harder mix.
 */
export function drawRound(n: number, tierIdx: number): Idiom[] {
  const t = TIER_WEIGHTS[Math.max(0, Math.min(5, tierIdx))] ?? TIER_WEIGHTS[0];
  const byDiff: Record<1 | 2 | 3 | 4 | 5, Idiom[]> = {
    1: IDIOMS.filter((i) => i.difficulty === 1),
    2: IDIOMS.filter((i) => i.difficulty === 2),
    3: IDIOMS.filter((i) => i.difficulty === 3),
    4: IDIOMS.filter((i) => i.difficulty === 4),
    5: IDIOMS.filter((i) => i.difficulty === 5),
  };
  const picks: Idiom[] = [];
  for (const lvl of [1, 2, 3, 4, 5] as const) {
    const want = Math.round(n * t[lvl]);
    if (want <= 0) continue;
    picks.push(...shuffle(byDiff[lvl]).slice(0, want));
  }
  // Top up if rounding left us short
  while (picks.length < n) {
    const extra = shuffle(IDIOMS).find(
      (i) => !picks.find((p) => p.hanzi === i.hanzi),
    );
    if (!extra) break;
    picks.push(extra);
  }
  return shuffle(picks).slice(0, n);
}

/**
 * Build a hand of `size` "last 2" cards for a given target idiom — including
 * the correct answer and plausible distractors drawn from the same dataset.
 */
export function buildHand(target: Idiom, size: number): { hand: string[]; answerIdx: number } {
  const correct = splitIdiom(target).last;
  const others = shuffle(IDIOMS.filter((i) => i.hanzi !== target.hanzi))
    .map((i) => splitIdiom(i).last)
    .filter((last, idx, arr) => arr.indexOf(last) === idx && last !== correct)
    .slice(0, size - 1);
  const hand = shuffle([correct, ...others]);
  return { hand, answerIdx: hand.indexOf(correct) };
}
