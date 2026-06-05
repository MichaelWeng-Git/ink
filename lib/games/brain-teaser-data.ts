/**
 * 脑筋急转弯 — classic Chinese brain teasers. Each question hinges on
 * a play on words, lateral thinking, or culture trick. The "right"
 * answer is rarely the obvious one. After answering, the player gets
 * a short explanation of WHY that's the answer — that's the learning
 * payoff.
 *
 * HSK 3-4 vocabulary level. Suitable for intermediate learners.
 */

export type QuizQuestion = {
  id: string;
  prompt: string;
  promptEn?: string;
  choices: string[];
  correctIdx: number;
  explanation: string;
  explanationEn?: string;
};

export const BRAIN_TEASERS: QuizQuestion[] = [
  {
    id: "bt1",
    prompt: "什么东西越用越多？",
    promptEn: "What gets MORE the more you use it?",
    choices: ["金钱", "时间", "知识", "粮食"],
    correctIdx: 2,
    explanation: "知识！学得越多，懂得越多。其它都是越用越少。",
    explanationEn: "Knowledge — the more you use it, the more you have. Everything else dwindles.",
  },
  {
    id: "bt2",
    prompt: "什么布剪不断？",
    promptEn: "What kind of 「布」 (cloth) can never be cut?",
    choices: ["丝布", "瀑布", "毛布", "麻布"],
    correctIdx: 1,
    explanation: "瀑布！「瀑布」里的「布」是水形成的，剪刀剪不断。",
    explanationEn: "瀑布 (waterfall) — has 布 in the name but is made of water, not cloth.",
  },
  {
    id: "bt3",
    prompt: "什么蛋打不烂、煮不熟、吃不下？",
    promptEn: "What kind of 「蛋」 (egg) can't be smashed, cooked, or eaten?",
    choices: ["鸵鸟蛋", "坏蛋", "鸡蛋", "鸭蛋"],
    correctIdx: 1,
    explanation: "坏蛋！「坏蛋」是骂人的话，不是真的蛋。",
    explanationEn: "坏蛋 (bad egg) = a slang word for a bad person, not a real egg.",
  },
  {
    id: "bt4",
    prompt: "什么车寸步难行？",
    promptEn: "What kind of 「车」 (vehicle) literally can't move an inch?",
    choices: ["风车", "汽车", "火车", "自行车"],
    correctIdx: 0,
    explanation: "风车！风车原地转，不能往前走。",
    explanationEn: "风车 (windmill) — it spins in place, never goes anywhere.",
  },
  {
    id: "bt5",
    prompt: "小明从二十米高的楼上掉下去，为什么没事？",
    promptEn: "Xiao Ming fell from a 20-meter building. Why wasn't he hurt?",
    choices: [
      "他穿了降落伞",
      "他从一楼窗户掉到自家的床上",
      "他是超人",
      "二十米其实不算高",
    ],
    correctIdx: 1,
    explanation: "他从「窗户」掉到房间里的床上 —— 楼有二十米高，但他只下了几米。",
    explanationEn: "He fell from a window into his own bed inside. The building was tall, but he barely dropped.",
  },
  {
    id: "bt6",
    prompt: "什么人没头脑？",
    promptEn: "What kind of 「人」 (person) has no brain?",
    choices: ["懒人", "木偶", "聪明人", "工人"],
    correctIdx: 1,
    explanation: "木偶！「木偶」是木头做的「人」，没有真的头脑。",
    explanationEn: "木偶 (puppet) — it's wooden, looks like a person, has no actual brain.",
  },
  {
    id: "bt7",
    prompt: "什么东西有头无脖子？",
    promptEn: "What has a head but no neck?",
    choices: ["木偶", "钉子", "婴儿", "鱼"],
    correctIdx: 1,
    explanation: "钉子！钉子有「钉头」，但没脖子。",
    explanationEn: "钉子 (nail) — it has a head but no neck.",
  },
  {
    id: "bt8",
    prompt: "哪种竹子不长在土里？",
    promptEn: "Which kind of bamboo doesn't grow in soil?",
    choices: ["毛竹", "爆竹", "斑竹", "湘妃竹"],
    correctIdx: 1,
    explanation: "爆竹！「爆竹」就是鞭炮，是火药做的，不是植物。",
    explanationEn: "爆竹 (firecracker) — has 竹 in the name but it's gunpowder, not a plant.",
  },
  {
    id: "bt9",
    prompt: "什么东西越洗越脏？",
    promptEn: "What gets DIRTIER the more you wash it?",
    choices: ["毛巾", "衣服", "水", "碗"],
    correctIdx: 2,
    explanation: "水！你洗东西，干净的水变成了脏水。",
    explanationEn: "Water — you start with clean water and end with dirty water.",
  },
  {
    id: "bt10",
    prompt: "小明走得很慢，为什么后面的人却追不上他？",
    promptEn: "Xiao Ming walks slowly. Why can no one behind him catch up?",
    choices: [
      "他在跑步机上",
      "后面没人",
      "他在飞机上",
      "其他人走得更慢",
    ],
    correctIdx: 1,
    explanation: "后面没有人！没人在后面，自然没人能追上他。",
    explanationEn: "There's no one behind him. If no one's chasing, no one can catch up.",
  },
];
