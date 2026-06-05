// Short, hand-curated reading passages.
// Each token is either a word (with pinyin + english) or a punctuation/space marker.

export type Token =
  | { kind: "word"; hanzi: string; pinyin: string; english: string }
  | { kind: "punct"; text: string };

export type Sentence = { tokens: Token[]; translation: string };

export type Question = {
  prompt: string;
  options: string[];
  answer: string;
};

export type Reader = {
  id: string;
  title: string;
  chineseTitle: string;
  hsk: 1 | 2 | 3 | 4;
  minutes: number;
  blurb: string;
  sentences: Sentence[];
  questions?: Question[];
};

const w = (hanzi: string, pinyin: string, english: string): Token => ({
  kind: "word",
  hanzi,
  pinyin,
  english,
});
const p = (text: string): Token => ({ kind: "punct", text });

export const readers: Reader[] = [
  {
    id: "first-day",
    title: "First Day",
    chineseTitle: "第一天",
    hsk: 1,
    minutes: 1,
    blurb: "A six-line story about meeting someone new.",
    sentences: [
      {
        tokens: [
          w("你好", "nǐ hǎo", "hello"),
          p("，"),
          w("我", "wǒ", "I"),
          w("叫", "jiào", "to be called"),
          w("小明", "Xiǎo Míng", "Xiao Ming (a name)"),
          p("。"),
        ],
        translation: "Hello, my name is Xiao Ming.",
      },
      {
        tokens: [
          w("你", "nǐ", "you"),
          w("叫", "jiào", "to be called"),
          w("什么", "shén me", "what"),
          p("？"),
        ],
        translation: "What's your name?",
      },
      {
        tokens: [
          w("我", "wǒ", "I"),
          w("叫", "jiào", "to be called"),
          w("李丽", "Lǐ Lì", "Li Li (a name)"),
          p("。"),
          w("我", "wǒ", "I"),
          w("是", "shì", "to be"),
          w("学生", "xué sheng", "student"),
          p("。"),
        ],
        translation: "I'm Li Li. I'm a student.",
      },
      {
        tokens: [
          w("我们", "wǒ men", "we"),
          w("是", "shì", "to be"),
          w("朋友", "péng you", "friend"),
          p("，"),
          w("好", "hǎo", "good"),
          w("不好", "bù hǎo", "not good?"),
          p("？"),
        ],
        translation: "Let's be friends, okay?",
      },
      {
        tokens: [
          w("好", "hǎo", "good"),
          p("！"),
          w("我们", "wǒ men", "we"),
          w("是", "shì", "to be"),
          w("朋友", "péng you", "friend"),
          p("。"),
        ],
        translation: "Yes! We're friends.",
      },
    ],
    questions: [
      {
        prompt: "What is the speaker's name?",
        options: ["小明", "李丽", "王明", "小李"],
        answer: "小明",
      },
      {
        prompt: "What does Li Li (李丽) do?",
        options: ["teacher", "student", "friend", "doctor"],
        answer: "student",
      },
      {
        prompt: "How does the conversation end?",
        options: [
          "They argue",
          "They become friends",
          "They walk away",
          "They eat together",
        ],
        answer: "They become friends",
      },
    ],
  },
  {
    id: "morning",
    title: "A Morning",
    chineseTitle: "早上",
    hsk: 1,
    minutes: 1,
    blurb: "What a quiet morning at home looks like.",
    sentences: [
      {
        tokens: [
          w("今天", "jīn tiān", "today"),
          w("早上", "zǎo shang", "morning"),
          p("，"),
          w("我", "wǒ", "I"),
          w("吃", "chī", "to eat"),
          w("米饭", "mǐ fàn", "rice"),
          p("。"),
        ],
        translation: "This morning, I ate rice.",
      },
      {
        tokens: [
          w("妈妈", "mā ma", "mother"),
          w("喝", "hē", "to drink"),
          w("茶", "chá", "tea"),
          p("，"),
          w("爸爸", "bà ba", "father"),
          w("喝", "hē", "to drink"),
          w("水", "shuǐ", "water"),
          p("。"),
        ],
        translation: "Mom drinks tea, Dad drinks water.",
      },
      {
        tokens: [
          w("我", "wǒ", "I"),
          w("看", "kàn", "to look at"),
          w("书", "shū", "book"),
          p("。"),
          w("书", "shū", "book"),
          w("很", "hěn", "very"),
          w("好", "hǎo", "good"),
          p("。"),
        ],
        translation: "I read a book. The book is good.",
      },
      {
        tokens: [
          w("猫", "māo", "cat"),
          w("睡觉", "shuì jiào", "to sleep"),
          p("。"),
          w("狗", "gǒu", "dog"),
          w("看", "kàn", "to look at"),
          w("我", "wǒ", "me"),
          p("。"),
        ],
        translation: "The cat sleeps. The dog looks at me.",
      },
    ],
    questions: [
      {
        prompt: "What does the speaker eat?",
        options: ["noodles", "rice", "bread", "dumplings"],
        answer: "rice",
      },
      {
        prompt: "What does Mom drink?",
        options: ["water", "milk", "tea", "coffee"],
        answer: "tea",
      },
      {
        prompt: "What is the cat doing?",
        options: ["eating", "looking at me", "sleeping", "playing"],
        answer: "sleeping",
      },
    ],
  },
  {
    id: "asking-the-way",
    title: "Asking the Way",
    chineseTitle: "问路",
    hsk: 2,
    minutes: 2,
    blurb: "A short exchange on a busy street.",
    sentences: [
      {
        tokens: [
          w("请问", "qǐng wèn", "excuse me"),
          p("，"),
          w("学校", "xué xiào", "school"),
          w("在", "zài", "at"),
          w("哪儿", "nǎr", "where"),
          p("？"),
        ],
        translation: "Excuse me, where is the school?",
      },
      {
        tokens: [
          w("学校", "xué xiào", "school"),
          w("在", "zài", "at"),
          w("前", "qián", "front"),
          w("面", "miàn", "side"),
          p("。"),
          w("走", "zǒu", "walk"),
          w("十", "shí", "ten"),
          w("分", "fēn", "minute"),
          w("钟", "zhōng", "clock"),
          p("。"),
        ],
        translation: "The school is up ahead. Walk for ten minutes.",
      },
      {
        tokens: [
          w("谢谢", "xiè xie", "thank you"),
          p("！"),
          w("再见", "zài jiàn", "goodbye"),
          p("。"),
        ],
        translation: "Thanks! Goodbye.",
      },
      {
        tokens: [
          w("不客气", "bú kè qi", "you're welcome"),
          p("，"),
          w("再见", "zài jiàn", "goodbye"),
          p("。"),
        ],
        translation: "You're welcome, bye.",
      },
    ],
    questions: [
      {
        prompt: "Where is the speaker trying to go?",
        options: ["restaurant", "home", "school", "shop"],
        answer: "school",
      },
      {
        prompt: "How long does it take to walk there?",
        options: ["five minutes", "ten minutes", "twenty minutes", "an hour"],
        answer: "ten minutes",
      },
      {
        prompt: "How does the speaker thank the stranger?",
        options: ["对不起", "请", "谢谢", "你好"],
        answer: "谢谢",
      },
    ],
  },
  {
    id: "at-the-restaurant",
    title: "At the Restaurant",
    chineseTitle: "在饭店",
    hsk: 2,
    minutes: 2,
    blurb: "Ordering dumplings, tea, and one cold glass of water.",
    sentences: [
      {
        tokens: [
          w("你", "nǐ", "you"),
          w("好", "hǎo", "good"),
          p("，"),
          w("我", "wǒ", "I"),
          w("要", "yào", "want"),
          w("饺子", "jiǎo zi", "dumplings"),
          p("。"),
        ],
        translation: "Hi, I'd like dumplings.",
      },
      {
        tokens: [
          w("好的", "hǎo de", "okay"),
          p("，"),
          w("喝", "hē", "drink"),
          w("什么", "shén me", "what"),
          p("？"),
        ],
        translation: "Okay, what would you like to drink?",
      },
      {
        tokens: [
          w("一", "yī", "one"),
          w("杯", "bēi", "cup"),
          w("茶", "chá", "tea"),
          p("，"),
          w("一", "yī", "one"),
          w("杯", "bēi", "cup"),
          w("水", "shuǐ", "water"),
          p("。"),
        ],
        translation: "One tea, one water.",
      },
      {
        tokens: [
          w("好", "hǎo", "good"),
          p("。"),
          w("请", "qǐng", "please"),
          w("等", "děng", "wait"),
          w("一下", "yí xià", "a moment"),
          p("。"),
        ],
        translation: "Sure. Please wait a moment.",
      },
    ],
    questions: [
      {
        prompt: "What does the customer order to eat?",
        options: ["noodles", "dumplings", "rice", "soup"],
        answer: "dumplings",
      },
      {
        prompt: "How many cups of tea does the customer order?",
        options: ["one", "two", "three", "none"],
        answer: "one",
      },
      {
        prompt: "What does the waiter ask after the food order?",
        options: [
          "What's your name?",
          "How are you?",
          "What do you want to drink?",
          "Where are you from?",
        ],
        answer: "What do you want to drink?",
      },
    ],
  },
];

export function getReader(id: string) {
  return readers.find((r) => r.id === id);
}
