// Real-world dialogues. Each turn is tokenized like reader passages so users
// can hover/tap any word to see pinyin + meaning.

import type { Token } from "@/lib/readers";

export type Turn = {
  speaker: "A" | "B";
  who: string; // role label, e.g., "You", "Waiter"
  tokens: Token[];
  translation: string;
};

export type Scenario = {
  id: string;
  title: string;
  chineseTitle: string;
  hsk: 1 | 2 | 3 | 4;
  setting: string; // 1-line scene
  blurb: string;
  vocab_focus: string[]; // key words to learn
  turns: Turn[];
};

const w = (hanzi: string, pinyin: string, english: string): Token => ({
  kind: "word",
  hanzi,
  pinyin,
  english,
});
const p = (text: string): Token => ({ kind: "punct", text });

export const scenarios: Scenario[] = [
  {
    id: "restaurant",
    title: "At a Restaurant",
    chineseTitle: "在饭店",
    hsk: 2,
    setting: "Lunchtime, a small noodle shop. You walk in alone.",
    blurb: "Order what you want, ask the price, pay, leave.",
    vocab_focus: ["要", "多少钱", "几个", "买单"],
    turns: [
      {
        speaker: "A",
        who: "Waiter",
        tokens: [
          w("你好", "nǐ hǎo", "hello"),
          p("，"),
          w("几", "jǐ", "how many"),
          w("位", "wèi", "(measure word for people)"),
          p("？"),
        ],
        translation: "Hello — for how many?",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("一", "yī", "one"),
          w("位", "wèi", "(person)"),
          p("。"),
          w("请", "qǐng", "please"),
          w("给我", "gěi wǒ", "give me"),
          w("菜单", "cài dān", "menu"),
          p("。"),
        ],
        translation: "Just one. Could you bring me the menu, please?",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("我", "wǒ", "I"),
          w("要", "yào", "want"),
          w("一碗", "yì wǎn", "one bowl"),
          w("牛肉面", "niú ròu miàn", "beef noodles"),
          p("，"),
          w("一杯", "yì bēi", "one cup"),
          w("茶", "chá", "tea"),
          p("。"),
        ],
        translation: "I'd like a bowl of beef noodles and a cup of tea.",
      },
      {
        speaker: "A",
        who: "Waiter",
        tokens: [
          w("好的", "hǎo de", "okay"),
          p("，"),
          w("请", "qǐng", "please"),
          w("等", "děng", "wait"),
          w("一下", "yí xià", "a moment"),
          p("。"),
        ],
        translation: "Got it — one moment, please.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("买单", "mǎi dān", "the bill"),
          p("！"),
          w("多少", "duō shao", "how much"),
          w("钱", "qián", "money"),
          p("？"),
        ],
        translation: "Check, please! How much?",
      },
      {
        speaker: "A",
        who: "Waiter",
        tokens: [
          w("一共", "yí gòng", "in total"),
          w("三十", "sān shí", "thirty"),
          w("八", "bā", "eight"),
          w("块", "kuài", "yuan"),
          p("。"),
        ],
        translation: "Thirty-eight yuan in total.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("谢谢", "xiè xie", "thank you"),
          p("，"),
          w("再见", "zài jiàn", "goodbye"),
          p("！"),
        ],
        translation: "Thank you, goodbye!",
      },
    ],
  },
  {
    id: "taxi",
    title: "Taking a Taxi",
    chineseTitle: "打出租车",
    hsk: 2,
    setting: "Outside the airport, a taxi pulls up.",
    blurb: "Tell the driver where to go, watch the meter, pay.",
    vocab_focus: ["去", "到", "停", "多远"],
    turns: [
      {
        speaker: "A",
        who: "Driver",
        tokens: [
          w("你好", "nǐ hǎo", "hello"),
          p("，"),
          w("去", "qù", "go to"),
          w("哪儿", "nǎr", "where"),
          p("？"),
        ],
        translation: "Hello — where to?",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("我", "wǒ", "I"),
          w("去", "qù", "go to"),
          w("北京", "Běi jīng", "Beijing"),
          w("饭店", "fàn diàn", "hotel"),
          p("。"),
          w("远", "yuǎn", "far"),
          w("吗", "ma", "(question)"),
          p("？"),
        ],
        translation: "Beijing Hotel, please. Is it far?",
      },
      {
        speaker: "A",
        who: "Driver",
        tokens: [
          w("不", "bù", "not"),
          w("远", "yuǎn", "far"),
          p("，"),
          w("二十", "èr shí", "twenty"),
          w("分钟", "fēn zhōng", "minutes"),
          p("。"),
        ],
        translation: "Not far — about twenty minutes.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("好", "hǎo", "okay"),
          p("。"),
          w("到了", "dào le", "(we) arrived"),
          w("请", "qǐng", "please"),
          w("叫", "jiào", "call"),
          w("我", "wǒ", "me"),
          p("。"),
        ],
        translation: "Got it. Let me know when we arrive.",
      },
      {
        speaker: "A",
        who: "Driver",
        tokens: [
          w("到了", "dào le", "we're here"),
          p("！"),
          w("一共", "yí gòng", "in total"),
          w("七十", "qī shí", "seventy"),
          w("块", "kuài", "yuan"),
          p("。"),
        ],
        translation: "We're here. Seventy yuan total.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("给", "gěi", "give"),
          w("你", "nǐ", "you"),
          w("一百", "yì bǎi", "one hundred"),
          p("，"),
          w("不用", "bú yòng", "no need"),
          w("找", "zhǎo", "give back / change"),
          w("了", "le", ""),
          p("。"),
        ],
        translation: "Here's a hundred — keep the change.",
      },
    ],
  },
  {
    id: "directions",
    title: "Asking for Directions",
    chineseTitle: "问路",
    hsk: 2,
    setting: "A busy street, you're looking for the subway.",
    blurb: "Politely interrupt a stranger, get directions, thank them.",
    vocab_focus: ["请问", "怎么走", "向左", "向右", "一直走"],
    turns: [
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("请问", "qǐng wèn", "excuse me"),
          p("，"),
          w("地铁站", "dì tiě zhàn", "subway station"),
          w("怎么", "zěn me", "how"),
          w("走", "zǒu", "walk / go"),
          p("？"),
        ],
        translation: "Excuse me — how do I get to the subway station?",
      },
      {
        speaker: "A",
        who: "Stranger",
        tokens: [
          w("一直", "yì zhí", "straight"),
          w("走", "zǒu", "walk"),
          p("，"),
          w("到", "dào", "until"),
          w("第二个", "dì èr ge", "the second"),
          w("路口", "lù kǒu", "intersection"),
          w("向左", "xiàng zuǒ", "turn left"),
          w("拐", "guǎi", "turn"),
          p("。"),
        ],
        translation: "Walk straight, then turn left at the second intersection.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("远", "yuǎn", "far"),
          w("吗", "ma", "?"),
          p("？"),
        ],
        translation: "Is it far?",
      },
      {
        speaker: "A",
        who: "Stranger",
        tokens: [
          w("不", "bù", "not"),
          w("远", "yuǎn", "far"),
          p("，"),
          w("五", "wǔ", "five"),
          w("分钟", "fēn zhōng", "minutes"),
          p("。"),
        ],
        translation: "Not far — five minutes.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("非常", "fēi cháng", "very"),
          w("感谢", "gǎn xiè", "thanks"),
          p("！"),
        ],
        translation: "Thank you so much!",
      },
    ],
  },
  {
    id: "shopping",
    title: "Shopping for Clothes",
    chineseTitle: "买衣服",
    hsk: 2,
    setting: "A clothing store. You see a shirt you like.",
    blurb: "Try it on, ask the price, negotiate a little, decide.",
    vocab_focus: ["试一试", "便宜", "贵", "件"],
    turns: [
      {
        speaker: "A",
        who: "Salesperson",
        tokens: [
          w("欢迎", "huān yíng", "welcome"),
          w("光临", "guāng lín", "(formal)"),
          p("！"),
          w("您", "nín", "you (formal)"),
          w("要", "yào", "want"),
          w("什么", "shén me", "what"),
          p("？"),
        ],
        translation: "Welcome! What can I get for you?",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("这件", "zhè jiàn", "this (item)"),
          w("衣服", "yī fu", "clothing"),
          w("多少", "duō shao", "how much"),
          w("钱", "qián", "money"),
          p("？"),
        ],
        translation: "How much is this shirt?",
      },
      {
        speaker: "A",
        who: "Salesperson",
        tokens: [
          w("二百", "èr bǎi", "two hundred"),
          w("块", "kuài", "yuan"),
          p("。"),
          w("您", "nín", "you"),
          w("可以", "kě yǐ", "can"),
          w("试一试", "shì yi shì", "try it on"),
          p("。"),
        ],
        translation: "Two hundred. Feel free to try it on.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("有点儿", "yǒu diǎnr", "a bit"),
          w("贵", "guì", "expensive"),
          p("，"),
          w("能", "néng", "can (be)"),
          w("便宜", "pián yi", "cheap / cheaper"),
          w("一点", "yì diǎn", "a little"),
          w("吗", "ma", "?"),
          p("？"),
        ],
        translation: "It's a bit expensive — can it be a little cheaper?",
      },
      {
        speaker: "A",
        who: "Salesperson",
        tokens: [
          w("一百", "yì bǎi", "one hundred"),
          w("八十", "bā shí", "eighty"),
          p("，"),
          w("最", "zuì", "most"),
          w("低", "dī", "low"),
          w("了", "le", ""),
          p("。"),
        ],
        translation: "180 — that's the lowest I can go.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("好", "hǎo", "okay"),
          p("，"),
          w("我", "wǒ", "I"),
          w("买", "mǎi", "buy"),
          w("了", "le", ""),
          p("。"),
        ],
        translation: "Okay, I'll take it.",
      },
    ],
  },
  {
    id: "doctor",
    title: "Visiting a Doctor",
    chineseTitle: "看医生",
    hsk: 3,
    setting: "Clinic reception. You woke up feeling rough.",
    blurb: "Describe symptoms, get a prescription, say thanks.",
    vocab_focus: ["不舒服", "头疼", "发烧", "药"],
    turns: [
      {
        speaker: "A",
        who: "Doctor",
        tokens: [
          w("您", "nín", "you (formal)"),
          w("哪儿", "nǎr", "where"),
          w("不舒服", "bù shū fu", "uncomfortable"),
          p("？"),
        ],
        translation: "Where does it feel bad?",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("我", "wǒ", "I"),
          w("头", "tóu", "head"),
          w("疼", "téng", "hurts"),
          p("，"),
          w("还", "hái", "also"),
          w("有点儿", "yǒu diǎnr", "a bit"),
          w("发烧", "fā shāo", "fever"),
          p("。"),
        ],
        translation: "I have a headache, and a slight fever.",
      },
      {
        speaker: "A",
        who: "Doctor",
        tokens: [
          w("从", "cóng", "from"),
          w("什么", "shén me", "what"),
          w("时候", "shí hou", "time"),
          w("开始", "kāi shǐ", "started"),
          p("？"),
        ],
        translation: "Since when?",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("昨天", "zuó tiān", "yesterday"),
          w("晚上", "wǎn shang", "evening"),
          p("。"),
        ],
        translation: "Yesterday evening.",
      },
      {
        speaker: "A",
        who: "Doctor",
        tokens: [
          w("不", "bù", "not"),
          w("严重", "yán zhòng", "serious"),
          p("。"),
          w("吃", "chī", "take (medicine)"),
          w("这个", "zhè ge", "this"),
          w("药", "yào", "medicine"),
          p("，"),
          w("多", "duō", "more"),
          w("喝", "hē", "drink"),
          w("水", "shuǐ", "water"),
          w("休息", "xiū xi", "rest"),
          p("。"),
        ],
        translation: "Nothing serious. Take this medicine, drink lots of water, rest up.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("谢谢", "xiè xie", "thanks"),
          w("医生", "yī shēng", "doctor"),
          p("。"),
        ],
        translation: "Thanks, doctor.",
      },
    ],
  },
  {
    id: "friend-home",
    title: "Visiting a Friend",
    chineseTitle: "去朋友家",
    hsk: 2,
    setting: "Saturday afternoon. Knocking on a friend's door.",
    blurb: "Greet, accept tea, compliment the home, say goodbye later.",
    vocab_focus: ["请进", "随便", "麻烦", "下次见"],
    turns: [
      {
        speaker: "A",
        who: "Friend",
        tokens: [
          w("欢迎", "huān yíng", "welcome"),
          p("！"),
          w("快", "kuài", "quickly / come"),
          w("请进", "qǐng jìn", "please come in"),
          p("。"),
        ],
        translation: "Welcome — come in, come in!",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("打扰", "dǎ rǎo", "disturb"),
          w("了", "le", ""),
          p("，"),
          w("你家", "nǐ jiā", "your home"),
          w("真", "zhēn", "really"),
          w("漂亮", "piào liang", "beautiful"),
          p("。"),
        ],
        translation: "Hope I'm not disturbing — your home is really lovely.",
      },
      {
        speaker: "A",
        who: "Friend",
        tokens: [
          w("不客气", "bú kè qi", "you're welcome"),
          p("，"),
          w("随便", "suí biàn", "feel free"),
          w("坐", "zuò", "sit"),
          p("。"),
          w("喝", "hē", "drink"),
          w("茶", "chá", "tea"),
          w("吗", "ma", "?"),
          p("？"),
        ],
        translation: "Don't mention it — make yourself at home. Tea?",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("好", "hǎo", "yes"),
          p("，"),
          w("麻烦", "má fan", "trouble (you)"),
          w("你", "nǐ", "you"),
          w("了", "le", ""),
          p("。"),
        ],
        translation: "Sure — sorry to put you to the trouble.",
      },
      {
        speaker: "B",
        who: "You",
        tokens: [
          w("我", "wǒ", "I"),
          w("该", "gāi", "should"),
          w("走", "zǒu", "leave"),
          w("了", "le", ""),
          p("。"),
          w("下次见", "xià cì jiàn", "see you next time"),
          p("！"),
        ],
        translation: "I should head off. See you next time!",
      },
      {
        speaker: "A",
        who: "Friend",
        tokens: [
          w("路上", "lù shàng", "on the road"),
          w("小心", "xiǎo xīn", "careful"),
          p("，"),
          w("再见", "zài jiàn", "goodbye"),
          p("！"),
        ],
        translation: "Take care on the way — bye!",
      },
    ],
  },
];

export function getScenario(id: string) {
  return scenarios.find((s) => s.id === id);
}
