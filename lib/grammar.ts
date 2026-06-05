// One grammar point per lesson. Keyed by `${gradeNumber}/${lessonId}`.
// Where missing, the lesson page simply skips the grammar card.

export type GrammarExample = {
  hanzi: string;
  pinyin: string;
  english: string;
};

export type GrammarPoint = {
  title: string; // short label, e.g. "X 是 Y"
  formula: string; // skeleton, with bold parts via Markdown-ish brackets [X]
  explanation: string; // 1-2 sentences in English
  examples: GrammarExample[];
};

export const GRAMMAR: Record<string, GrammarPoint> = {
  // ---- Grade 1 ----
  "1/hello": {
    title: "X 叫 Y — naming yourself",
    formula: "[Subject] 叫 [Name].",
    explanation:
      "叫 (jiào, 'to be called') is how you state someone's name. Use it for first names, full names, even nicknames. To ask, swap in 什么 ('what').",
    examples: [
      { hanzi: "我叫小明。", pinyin: "Wǒ jiào Xiǎo Míng.", english: "My name is Xiao Ming." },
      { hanzi: "你叫什么名字？", pinyin: "Nǐ jiào shén me míng zi?", english: "What's your name?" },
      { hanzi: "她叫王丽。", pinyin: "Tā jiào Wáng Lì.", english: "Her name is Wang Li." },
    ],
  },
  "1/yes-no": {
    title: "是 / 不是 — yes and no",
    formula: "[Subject] 是 / 不是 [Noun].",
    explanation:
      "是 (shì) is 'to be' for noun = noun. Negate it by putting 不 (bù) directly in front. Note: 不 is pronounced bú before a fourth-tone syllable.",
    examples: [
      { hanzi: "我是学生。", pinyin: "Wǒ shì xué sheng.", english: "I am a student." },
      { hanzi: "他不是老师。", pinyin: "Tā bú shì lǎo shī.", english: "He is not a teacher." },
      { hanzi: "你是中国人吗？", pinyin: "Nǐ shì Zhōng guó rén ma?", english: "Are you Chinese?" },
    ],
  },
  "1/numbers": {
    title: "Numbers + measure words",
    formula: "[Number] [Measure Word] [Noun].",
    explanation:
      "Chinese never says 'three book'. You always insert a measure word between the number and the noun. The general-purpose one is 个 (gè). Each noun has its own ideal one — 本 for books, 杯 for cups, 只 for animals.",
    examples: [
      { hanzi: "三个人", pinyin: "sān ge rén", english: "three people" },
      { hanzi: "两本书", pinyin: "liǎng běn shū", english: "two books" },
      { hanzi: "一杯茶", pinyin: "yì bēi chá", english: "one cup of tea" },
    ],
  },
  "1/family": {
    title: "的 — possession",
    formula: "[Owner] 的 [Thing].",
    explanation:
      "的 (de) marks possession, like English 's. With close family it's often dropped: '我妈妈' is more natural than '我的妈妈'.",
    examples: [
      { hanzi: "我的书", pinyin: "wǒ de shū", english: "my book" },
      { hanzi: "妈妈的茶", pinyin: "mā ma de chá", english: "mom's tea" },
      { hanzi: "我妹妹", pinyin: "wǒ mèi mei", english: "my younger sister (de dropped)" },
    ],
  },

  // ---- Grade 2 ----
  "2/time": {
    title: "Time word goes first",
    formula: "[Time], [Subject] [Verb] [Object].",
    explanation:
      "Unlike English, time expressions go BEFORE the verb, usually right after the subject — or even at the very start of the sentence.",
    examples: [
      { hanzi: "我今天吃米饭。", pinyin: "Wǒ jīn tiān chī mǐ fàn.", english: "I'm eating rice today." },
      { hanzi: "明天见！", pinyin: "Míng tiān jiàn!", english: "See you tomorrow!" },
      { hanzi: "现在我没有时间。", pinyin: "Xiàn zài wǒ méi yǒu shí jiān.", english: "I don't have time right now." },
    ],
  },
  "2/colors": {
    title: "[Color] 色的 [Noun] — 'a red one'",
    formula: "[Color]色的 [Noun]  /  [Subject] 是 [Color]色的.",
    explanation:
      "Colors usually attach to a noun via 色的 ('color + de'). Drop the noun if context is clear: '红色的' = 'the red one'.",
    examples: [
      { hanzi: "我喜欢红色的茶。", pinyin: "Wǒ xǐ huan hóng sè de chá.", english: "I like red tea (black tea)." },
      { hanzi: "我的猫是黑色的。", pinyin: "Wǒ de māo shì hēi sè de.", english: "My cat is black." },
      { hanzi: "你喜欢什么颜色？", pinyin: "Nǐ xǐ huan shén me yán sè?", english: "What color do you like?" },
    ],
  },
  "2/body": {
    title: "Describing a part — 我的眼睛很大",
    formula: "[Owner] 的 [Body Part] 很 [Adjective].",
    explanation:
      "Use 很 (hěn, 'very') as a connector, not for emphasis. '我的眼睛大' sounds incomplete; '很大' makes it a proper sentence.",
    examples: [
      { hanzi: "她的头发很长。", pinyin: "Tā de tóu fa hěn cháng.", english: "Her hair is long." },
      { hanzi: "我的脚很疼。", pinyin: "Wǒ de jiǎo hěn téng.", english: "My foot hurts." },
      { hanzi: "他眼睛很大。", pinyin: "Tā yǎn jing hěn dà.", english: "He has big eyes." },
    ],
  },
  "2/animals": {
    title: "有 / 没有 — to have",
    formula: "[Subject] 有 / 没有 [Object].",
    explanation:
      "有 (yǒu) means 'to have'. Negation is 没有 — NOT 不有. This is the one major exception to the 不 rule.",
    examples: [
      { hanzi: "我有一只猫。", pinyin: "Wǒ yǒu yì zhī māo.", english: "I have one cat." },
      { hanzi: "他没有狗。", pinyin: "Tā méi yǒu gǒu.", english: "He doesn't have a dog." },
      { hanzi: "你有时间吗？", pinyin: "Nǐ yǒu shí jiān ma?", english: "Do you have time?" },
    ],
  },

  // ---- Grade 3 ----
  "3/verbs": {
    title: "Subject-Verb-Object",
    formula: "[Subject] [Verb] [Object].",
    explanation:
      "Mandarin's basic word order matches English. Once you have a subject, a verb, and an object, you have a sentence — no conjugations to memorize.",
    examples: [
      { hanzi: "我吃苹果。", pinyin: "Wǒ chī píng guǒ.", english: "I eat an apple." },
      { hanzi: "他看书。", pinyin: "Tā kàn shū.", english: "He reads a book." },
      { hanzi: "我们学习汉语。", pinyin: "Wǒ men xué xí hàn yǔ.", english: "We study Chinese." },
    ],
  },
  "3/food": {
    title: "了 — completion",
    formula: "[Subject] [Verb] 了 [Object].",
    explanation:
      "了 (le) after a verb signals the action is done. Not a tense — Chinese has no tenses — just a marker that something has changed or completed.",
    examples: [
      { hanzi: "我吃了米饭。", pinyin: "Wǒ chī le mǐ fàn.", english: "I ate the rice." },
      { hanzi: "他喝了茶。", pinyin: "Tā hē le chá.", english: "He drank the tea." },
      { hanzi: "我们买了苹果。", pinyin: "Wǒ men mǎi le píng guǒ.", english: "We bought apples." },
    ],
  },
  "3/school": {
    title: "在 — to be located at",
    formula: "[Subject] 在 [Place].  /  [Subject] 在 [Place] [Verb].",
    explanation:
      "在 (zài) does double duty: as a verb meaning 'to be at', and as a preposition before location words for any other verb.",
    examples: [
      { hanzi: "我在学校。", pinyin: "Wǒ zài xué xiào.", english: "I'm at school." },
      { hanzi: "她在家吃饭。", pinyin: "Tā zài jiā chī fàn.", english: "She's eating at home." },
      { hanzi: "书在桌子上。", pinyin: "Shū zài zhuō zi shàng.", english: "The book is on the table." },
    ],
  },

  // ---- Grade 4 ----
  "4/question-words": {
    title: "Question words stay in place",
    formula: "Replace the unknown noun with the question word.",
    explanation:
      "Chinese doesn't move question words to the front. 'You eat what?' is the natural order: 你吃什么? Same for 谁 (who), 哪儿 (where), 几 (how many).",
    examples: [
      { hanzi: "你吃什么？", pinyin: "Nǐ chī shén me?", english: "What are you eating?" },
      { hanzi: "他是谁？", pinyin: "Tā shì shéi?", english: "Who is he?" },
      { hanzi: "学校在哪儿？", pinyin: "Xué xiào zài nǎr?", english: "Where is the school?" },
    ],
  },
  "4/polite": {
    title: "请 — making a polite request",
    formula: "请 [Verb Phrase].",
    explanation:
      "请 (qǐng) at the start of a sentence is the polite imperative — 'please [do something]'. Always sounds gracious, never bossy.",
    examples: [
      { hanzi: "请坐。", pinyin: "Qǐng zuò.", english: "Please sit." },
      { hanzi: "请等一下。", pinyin: "Qǐng děng yí xià.", english: "Please wait a moment." },
      { hanzi: "请问，你叫什么？", pinyin: "Qǐng wèn, nǐ jiào shén me?", english: "Excuse me, what's your name?" },
    ],
  },
  "4/this-that": {
    title: "这 / 那 + measure word + noun",
    formula: "这 / 那 + [Measure Word] + [Noun].",
    explanation:
      "'This book' isn't 这书 — you need a measure word in between: 这本书. Same with 那 (that). Most common pairing is 这个 / 那个.",
    examples: [
      { hanzi: "这本书很好。", pinyin: "Zhè běn shū hěn hǎo.", english: "This book is good." },
      { hanzi: "那个人是我哥哥。", pinyin: "Nà ge rén shì wǒ gē ge.", english: "That person is my older brother." },
      { hanzi: "我喜欢这只猫。", pinyin: "Wǒ xǐ huan zhè zhī māo.", english: "I like this cat." },
    ],
  },

  // ---- Grade 5 ----
  "5/directions": {
    title: "Position words sit AFTER the noun",
    formula: "[Noun] [Position Word] (= 'on/under/in/next to the noun').",
    explanation:
      "Where English says 'on the table', Chinese says '桌子上' (table-on). The position word follows the noun, glued together.",
    examples: [
      { hanzi: "书在桌子上。", pinyin: "Shū zài zhuō zi shàng.", english: "The book is on the table." },
      { hanzi: "猫在房子里。", pinyin: "Māo zài fáng zi lǐ.", english: "The cat is in the house." },
      { hanzi: "学校在饭店前面。", pinyin: "Xué xiào zài fàn diàn qián miàn.", english: "The school is in front of the restaurant." },
    ],
  },
  "5/transport": {
    title: "坐 [vehicle] — to take transport",
    formula: "坐 [Vehicle] 去 [Place].",
    explanation:
      "坐 (zuò, literally 'to sit') is the verb for using public transport. 'I took the train' = 我坐火车. For driving yourself, use 开 (kāi); for riding (bike), 骑 (qí).",
    examples: [
      { hanzi: "我坐地铁去学校。", pinyin: "Wǒ zuò dì tiě qù xué xiào.", english: "I take the subway to school." },
      { hanzi: "他坐飞机去北京。", pinyin: "Tā zuò fēi jī qù Běi jīng.", english: "He flies to Beijing." },
      { hanzi: "我骑自行车。", pinyin: "Wǒ qí zì xíng chē.", english: "I ride a bicycle." },
    ],
  },
  "5/places": {
    title: "去 + [place] — to go somewhere",
    formula: "[Subject] 去 [Place].",
    explanation:
      "去 (qù) = 'to go'. Just put the destination right after — no preposition needed. To say 'come here' it's 来 (lái); to express 'come back' it's 回 (huí).",
    examples: [
      { hanzi: "我去商店。", pinyin: "Wǒ qù shāng diàn.", english: "I'm going to the shop." },
      { hanzi: "你去哪儿？", pinyin: "Nǐ qù nǎr?", english: "Where are you going?" },
      { hanzi: "我们回家吧。", pinyin: "Wǒ men huí jiā ba.", english: "Let's go home." },
    ],
  },

  // ---- Grade 6 ----
  "6/telling-time": {
    title: "Telling the time — 几点 / X 点 Y 分",
    formula: "[Number]点[Number]分.",
    explanation:
      "X 点 = X o'clock. X 点 Y 分 = X:Y. 半 = half past. 现在几点 = 'what time is it now?'",
    examples: [
      { hanzi: "现在几点？", pinyin: "Xiàn zài jǐ diǎn?", english: "What time is it now?" },
      { hanzi: "三点半", pinyin: "sān diǎn bàn", english: "3:30" },
      { hanzi: "七点二十分", pinyin: "qī diǎn èr shí fēn", english: "7:20" },
    ],
  },
  "6/frequency": {
    title: "Frequency words — before the verb",
    formula: "[Subject] [Frequency] [Verb] [Object].",
    explanation:
      "经常 (often), 总是 (always), 有时候 (sometimes) all sit between subject and verb. With negation, 从来 ('ever') pairs with 不 / 没: 我从来不喝咖啡 = 'I never drink coffee.'",
    examples: [
      { hanzi: "我经常喝茶。", pinyin: "Wǒ jīng cháng hē chá.", english: "I often drink tea." },
      { hanzi: "他有时候迟到。", pinyin: "Tā yǒu shí hou chí dào.", english: "He's sometimes late." },
      { hanzi: "我从来不吃肉。", pinyin: "Wǒ cóng lái bù chī ròu.", english: "I never eat meat." },
    ],
  },
  "6/seasons": {
    title: "在 [season] [verb] — 'in spring I…'",
    formula: "在 [Season] [Subject] [Verb] [Object].",
    explanation:
      "'In spring' = 在春天 — same pattern as locations. The seasons themselves stand alone or take 天: 春 / 春天.",
    examples: [
      { hanzi: "在春天，花很多。", pinyin: "Zài chūn tiān, huā hěn duō.", english: "In spring, there are lots of flowers." },
      { hanzi: "夏天很热。", pinyin: "Xià tiān hěn rè.", english: "Summer is hot." },
      { hanzi: "我喜欢秋天。", pinyin: "Wǒ xǐ huan qiū tiān.", english: "I like autumn." },
    ],
  },

  // ---- Grade 7 ----
  "7/emotions": {
    title: "很 + adjective — basic descriptions",
    formula: "[Subject] 很 [Adjective].",
    explanation:
      "Adjectives don't take 是. '我很高兴' is 'I am happy', not '我是高兴的'. The 很 here doesn't really mean 'very' — it's just structural.",
    examples: [
      { hanzi: "我很高兴。", pinyin: "Wǒ hěn gāo xìng.", english: "I'm happy." },
      { hanzi: "他很累。", pinyin: "Tā hěn lèi.", english: "He's tired." },
      { hanzi: "你饿吗？", pinyin: "Nǐ è ma?", english: "Are you hungry?" },
    ],
  },
  "7/health": {
    title: "[Body part] 疼 — saying it hurts",
    formula: "[Body Part] 疼.",
    explanation:
      "Where English says 'my head hurts' with 'I have' implied, Chinese is direct: 头疼 — head hurts. No verb 'to have' needed.",
    examples: [
      { hanzi: "我头疼。", pinyin: "Wǒ tóu téng.", english: "I have a headache." },
      { hanzi: "他肚子疼。", pinyin: "Tā dù zi téng.", english: "His stomach hurts." },
      { hanzi: "你哪儿不舒服？", pinyin: "Nǐ nǎr bù shū fu?", english: "Where does it feel bad?" },
    ],
  },
  "7/personality": {
    title: "Adverbs of degree — 真 / 太 / 非常",
    formula: "[Subject] [Adverb] [Adjective].",
    explanation:
      "真 = really, 太 = too (often pairs with 了 at the end), 非常 = extremely. Slot them in front of the adjective.",
    examples: [
      { hanzi: "她真聪明！", pinyin: "Tā zhēn cōng míng!", english: "She's really clever!" },
      { hanzi: "今天太累了。", pinyin: "Jīn tiān tài lèi le.", english: "Today is too tiring." },
      { hanzi: "非常好！", pinyin: "Fēi cháng hǎo!", english: "Excellent!" },
    ],
  },

  // ---- Grade 8 ----
  "8/festivals": {
    title: "过 [festival] — to celebrate",
    formula: "过 [Festival/Holiday/Birthday].",
    explanation:
      "过 (guò) literally means 'to pass through'. For festivals and birthdays, it means 'to celebrate' — 过春节 = celebrate Chinese New Year.",
    examples: [
      { hanzi: "我们过春节。", pinyin: "Wǒ men guò chūn jié.", english: "We celebrate Spring Festival." },
      { hanzi: "你过生日吗？", pinyin: "Nǐ guò shēng rì ma?", english: "Are you celebrating your birthday?" },
      { hanzi: "中秋节过得很好。", pinyin: "Zhōng qiū jié guò de hěn hǎo.", english: "Mid-Autumn went well." },
    ],
  },
  "8/food-culture": {
    title: "吃 / 喝 + food, but not always",
    formula: "吃 [solid food].  喝 [liquid].",
    explanation:
      "Use 吃 for things you chew, 喝 for things you sip. Soup is a special case — Chinese 喝汤 (drink soup), not 吃汤. Cigarettes? 抽烟 (chōu yān). Medicine: 吃药.",
    examples: [
      { hanzi: "我吃饺子。", pinyin: "Wǒ chī jiǎo zi.", english: "I eat dumplings." },
      { hanzi: "他喝汤。", pinyin: "Tā hē tāng.", english: "He's drinking soup." },
      { hanzi: "你要吃药。", pinyin: "Nǐ yào chī yào.", english: "You need to take medicine." },
    ],
  },
  "8/places-china": {
    title: "Place names need 在 to mean 'at/in'",
    formula: "[Subject] 在 [Place name] [Verb] / 在 [Place name].",
    explanation:
      "'I am in Beijing' = 我在北京. Without 在, the place name is just a topic. Use 去 to go to a place, 在 to stay there, 从 (cóng) to come from one.",
    examples: [
      { hanzi: "我在北京。", pinyin: "Wǒ zài Běi jīng.", english: "I'm in Beijing." },
      { hanzi: "他从上海来。", pinyin: "Tā cóng Shàng hǎi lái.", english: "He's from Shanghai." },
      { hanzi: "我们去长城。", pinyin: "Wǒ men qù Cháng chéng.", english: "We're going to the Great Wall." },
    ],
  },

  // ---- Grade 9 ----
  "9/connectors": {
    title: "因为…所以… — paired connectors",
    formula: "因为 [Reason]，所以 [Result].",
    explanation:
      "Mandarin loves connector pairs: 因为…所以 (because…so), 虽然…但是 (although…but), 如果…就 (if…then). Both halves usually appear together.",
    examples: [
      { hanzi: "因为下雨，所以我没去。", pinyin: "Yīn wèi xià yǔ, suǒ yǐ wǒ méi qù.", english: "Because it rained, I didn't go." },
      { hanzi: "虽然累，但是很开心。", pinyin: "Suī rán lèi, dàn shì hěn kāi xīn.", english: "Although tired, very happy." },
      { hanzi: "如果你来，我就高兴。", pinyin: "Rú guǒ nǐ lái, wǒ jiù gāo xìng.", english: "If you come, I'll be happy." },
    ],
  },
  "9/opinion": {
    title: "我觉得 / 我认为 — softening an opinion",
    formula: "我觉得 / 我认为 [Statement].",
    explanation:
      "Both mean 'I think', but 觉得 is everyday-soft (suggests a feeling), 认为 is more committed (suggests a position). 也许 ('maybe') and 当然 ('of course') sit before the verb.",
    examples: [
      { hanzi: "我觉得这个很好。", pinyin: "Wǒ jué de zhè ge hěn hǎo.", english: "I think this is good." },
      { hanzi: "我认为他不对。", pinyin: "Wǒ rèn wéi tā bú duì.", english: "I believe he's wrong." },
      { hanzi: "也许明天下雨。", pinyin: "Yě xǔ míng tiān xià yǔ.", english: "Maybe it'll rain tomorrow." },
    ],
  },
  "9/idioms": {
    title: "成语 — using set phrases naturally",
    formula: "Insert as a fixed unit, like a noun or adjective.",
    explanation:
      "Chinese set phrases (成语 chéng yǔ) are usually four characters and behave grammatically like a single word. Don't try to translate piece by piece — learn each as a unit.",
    examples: [
      { hanzi: "他写得马马虎虎。", pinyin: "Tā xiě de mǎ ma hū hū.", english: "He writes so-so." },
      { hanzi: "差不多吧。", pinyin: "Chà bu duō ba.", english: "Pretty much, I'd say." },
      { hanzi: "加油！", pinyin: "Jiā yóu!", english: "Go for it!" },
    ],
  },
};

export function getGrammar(grade: number, lessonId: string): GrammarPoint | null {
  return GRAMMAR[`${grade}/${lessonId}`] ?? null;
}
