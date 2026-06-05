// Hand-curated character breakdowns for the chars in our curriculum.
// Each entry: components (visual parts) + a brief origin story.

export type Etymology = {
  components: { hanzi: string; meaning: string }[];
  story: string;
};

export const ETYMOLOGY: Record<string, Etymology> = {
  // Grade 1 — pronouns, hello, numbers, family, yes/no
  你: {
    components: [
      { hanzi: "亻", meaning: "person (radical)" },
      { hanzi: "尔", meaning: "you, that" },
    ],
    story: "A person + 'you/that' — the person you're addressing.",
  },
  好: {
    components: [
      { hanzi: "女", meaning: "woman" },
      { hanzi: "子", meaning: "child" },
    ],
    story: "Woman + child = good. The most fundamental 'good' in old Chinese.",
  },
  我: {
    components: [{ hanzi: "我", meaning: "(whole)" }],
    story:
      "Originally a pictograph of a weapon (a halberd). Borrowed phonetically to mean 'I'.",
  },
  们: {
    components: [
      { hanzi: "亻", meaning: "person" },
      { hanzi: "门", meaning: "gate" },
    ],
    story:
      "Person + gate, used purely phonetically as the plural marker for people.",
  },
  叫: {
    components: [
      { hanzi: "口", meaning: "mouth" },
      { hanzi: "丩", meaning: "twisted" },
    ],
    story: "Mouth + a 'twisted' phonetic — to cry out, to be called.",
  },
  是: {
    components: [
      { hanzi: "日", meaning: "sun" },
      { hanzi: "正", meaning: "correct, upright" },
    ],
    story: "Sun + correct = 'as it is'. Means 'to be' and 'yes'.",
  },
  不: {
    components: [{ hanzi: "不", meaning: "(whole)" }],
    story:
      "Pictograph of a bird flying upward and away — turned into the basic word for 'not'.",
  },
  对: {
    components: [
      { hanzi: "又", meaning: "hand" },
      { hanzi: "寸", meaning: "inch / measure" },
    ],
    story:
      "A hand measuring — the right hand, a precise reply. Means 'correct, facing'.",
  },
  一: { components: [{ hanzi: "一", meaning: "one stroke" }], story: "One. A single horizontal line." },
  二: { components: [{ hanzi: "二", meaning: "two strokes" }], story: "Two. Two horizontal lines." },
  三: { components: [{ hanzi: "三", meaning: "three strokes" }], story: "Three. Three horizontal lines." },
  四: {
    components: [
      { hanzi: "囗", meaning: "enclosure" },
      { hanzi: "八", meaning: "eight / divide" },
    ],
    story: "An enclosure + a divider. Originally pictographic of nostrils.",
  },
  五: {
    components: [{ hanzi: "五", meaning: "(whole)" }],
    story: "Crossing lines between heaven and earth — five.",
  },
  六: { components: [{ hanzi: "六", meaning: "(whole)" }], story: "Pictograph of a hut. Borrowed for the number six." },
  七: { components: [{ hanzi: "七", meaning: "(whole)" }], story: "A pictograph of cutting — borrowed for seven." },
  八: { components: [{ hanzi: "八", meaning: "two diverging lines" }], story: "Two lines splitting apart — eight." },
  九: { components: [{ hanzi: "九", meaning: "(whole)" }], story: "Pictograph of an elbow / hooked arm — borrowed for nine." },
  十: { components: [{ hanzi: "十", meaning: "(whole)" }], story: "A vertical needle crossing a horizontal — ten." },
  爸: {
    components: [
      { hanzi: "父", meaning: "father" },
      { hanzi: "巴", meaning: "(phonetic) ba" },
    ],
    story: "Father + a phonetic 'ba'. Doubled to 爸爸 = dad.",
  },
  妈: {
    components: [
      { hanzi: "女", meaning: "woman" },
      { hanzi: "马", meaning: "horse (phonetic)" },
    ],
    story: "Woman + horse (sound 'ma'). Doubled to 妈妈 = mom.",
  },
  哥: {
    components: [
      { hanzi: "可", meaning: "(phonetic) ke" },
      { hanzi: "可", meaning: "(repeated)" },
    ],
    story: "Two 可 stacked, phonetically 'ge'. Doubled to 哥哥 = older brother.",
  },
  姐: {
    components: [
      { hanzi: "女", meaning: "woman" },
      { hanzi: "且", meaning: "also (phonetic)" },
    ],
    story: "Woman + 'also' (phonetic 'jie'). 姐姐 = older sister.",
  },
  弟: {
    components: [{ hanzi: "弟", meaning: "(whole)" }],
    story: "A pictograph of cord wound around a stake — younger brother.",
  },
  妹: {
    components: [
      { hanzi: "女", meaning: "woman" },
      { hanzi: "未", meaning: "not yet (phonetic)" },
    ],
    story: "Woman + 'not yet' = the younger one. 妹妹 = younger sister.",
  },
  // Grade 2-3 essentials
  今: {
    components: [{ hanzi: "今", meaning: "(whole)" }],
    story: "A roof + an inverted person — a moment captured. Means 'now, this'.",
  },
  天: {
    components: [
      { hanzi: "一", meaning: "above" },
      { hanzi: "大", meaning: "great person" },
    ],
    story: "A great person with a line above the head — heaven, day, sky.",
  },
  明: {
    components: [
      { hanzi: "日", meaning: "sun" },
      { hanzi: "月", meaning: "moon" },
    ],
    story: "Sun + moon = bright, clear, the next day.",
  },
  红: {
    components: [
      { hanzi: "纟", meaning: "silk thread" },
      { hanzi: "工", meaning: "work (phonetic)" },
    ],
    story: "Silk + 'gong' (phonetic 'hong'). Originally a silk dye color.",
  },
  黄: {
    components: [{ hanzi: "黄", meaning: "(whole)" }],
    story:
      "Pictograph of a person wearing a jade ornament — the color of jade and earth.",
  },
  蓝: {
    components: [
      { hanzi: "艹", meaning: "grass" },
      { hanzi: "监", meaning: "(phonetic) lan" },
    ],
    story: "Grass + a phonetic — the indigo plant, source of blue dye.",
  },
  吃: {
    components: [
      { hanzi: "口", meaning: "mouth" },
      { hanzi: "乞", meaning: "to beg (phonetic)" },
    ],
    story: "Mouth + 'beg' (phonetic 'qi') — to take into the mouth.",
  },
  喝: {
    components: [
      { hanzi: "口", meaning: "mouth" },
      { hanzi: "曷", meaning: "(phonetic) he" },
    ],
    story: "Mouth + 'he' phonetic — to drink.",
  },
  看: {
    components: [
      { hanzi: "手", meaning: "hand" },
      { hanzi: "目", meaning: "eye" },
    ],
    story: "A hand shading the eye — to look.",
  },
  说: {
    components: [
      { hanzi: "讠", meaning: "speech" },
      { hanzi: "兑", meaning: "exchange (phonetic)" },
    ],
    story: "Speech radical + 'exchange' phonetic — to speak, explain.",
  },
  学: {
    components: [
      { hanzi: "𭕄", meaning: "child / hands above" },
      { hanzi: "子", meaning: "child" },
    ],
    story:
      "Hands learning a child. The act of teaching and learning, joined.",
  },
  茶: {
    components: [
      { hanzi: "艹", meaning: "grass" },
      { hanzi: "余", meaning: "(phonetic) cha" },
    ],
    story: "Grass radical + 'yu' phonetic. The plant whose leaves we steep.",
  },
  水: {
    components: [{ hanzi: "水", meaning: "(whole)" }],
    story: "A pictograph of a flowing stream — water.",
  },
  书: {
    components: [{ hanzi: "书", meaning: "(whole)" }],
    story: "A simplified form of 書 — a hand holding a brush over an inkstone.",
  },
};

export function getEtymology(hanzi: string): Etymology | null {
  // Look up first char of multi-char words
  const ch = hanzi[0];
  return ETYMOLOGY[ch] ?? null;
}

// For multi-character words, show breakdown of each char
export function getMultiEtymology(
  hanzi: string,
): { char: string; etym: Etymology | null }[] {
  return Array.from(hanzi).map((ch) => ({
    char: ch,
    etym: ETYMOLOGY[ch] ?? null,
  }));
}
