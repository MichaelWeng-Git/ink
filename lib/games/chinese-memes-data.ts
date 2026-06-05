/**
 * 中文梗 / 网络流行语 — decode modern Chinese internet slang and pop
 * culture phrases. Each question shows a meme/slang term, player
 * picks the correct meaning. Explanation gives the cultural context.
 *
 * Great for learners who want to sound like a real Chinese friend
 * online, not a textbook.
 */

import type { QuizQuestion } from "./brain-teaser-data";

/**
 * Each meme can optionally carry a video URL. Three formats supported:
 *   - YouTube embed: "https://www.youtube.com/embed/XXXX"
 *   - Direct MP4 / WebM: "https://.../clip.mp4"
 *   - GIF: "https://.../meme.gif"
 *
 * Wire them up here as you find good clips. Missing videos show a
 * stylised big-hanzi placeholder so the feed still flows.
 */
export const MEME_VIDEOS: Record<string, string | undefined> = {
  m1: undefined,  // yyds
  m2: undefined,  // 躺平
  m3: undefined,  // 内卷
  m4: undefined,  // 真香
  m5: undefined,  // 打工人
  m6: undefined,  // 凡尔赛
  m7: undefined,  // 绝绝子
  m8: undefined,  // emo
  m9: undefined,  // 破防了
  m10: undefined, // 奥力给
};

export const CHINESE_MEMES: QuizQuestion[] = [
  {
    id: "m1",
    prompt: "「YYDS」是什么意思？",
    promptEn: "What does 「YYDS」 mean?",
    choices: ["永远单身", "永远的神", "夜夜大睡", "永远第三"],
    correctIdx: 1,
    explanation: "「永远的神」(yǒngyuǎn de shén) —— 形容某人/某事极厉害，'forever GOAT'。比如「这部电影 yyds！」",
    explanationEn: "「永远的神」(forever god) — used to crown the best of all time. e.g. 'This movie is yyds!'",
  },
  {
    id: "m2",
    prompt: "「躺平」表达什么态度？",
    promptEn: "What attitude does 「躺平」(lying flat) express?",
    choices: [
      "努力工作往上爬",
      "拒绝内卷、不追求过多",
      "去旅游度假",
      "继续读书学习",
    ],
    correctIdx: 1,
    explanation: "「躺平」是 2021 年的热词 —— 年轻人对过度竞争（内卷）的反抗，选择最低成本生活。",
    explanationEn: "「Lying flat」 — a 2021 buzzword. Young people opting out of overcompetition (内卷). 'I quit the rat race.'",
  },
  {
    id: "m3",
    prompt: "「内卷」是什么意思？",
    promptEn: "What does 「内卷」 (involution) mean?",
    choices: [
      "卷起头发的样子",
      "圈内人之间无意义的竞争",
      "肚子里的胃卷起来",
      "中国的卷饼",
    ],
    correctIdx: 1,
    explanation: "「内卷」(nèijuǎn) —— 同一群体内不健康地过度竞争。原是社会学术语，现指打工人/学生疯狂内耗。",
    explanationEn: "「Involution」 — toxic in-group overcompetition. Originally academic, now means 'we're all burning out trying to outdo each other'.",
  },
  {
    id: "m4",
    prompt: "朋友说「真香！」是什么意思？",
    promptEn: "Your friend says 「真香！」(zhēn xiāng). What do they mean?",
    choices: [
      "饭很香",
      "我以前说不要，现在打脸了",
      "你身上有香水味",
      "再见",
    ],
    correctIdx: 1,
    explanation: "「真香」原指食物香，现在的梗是：嘴上说不要，最后还是开心接受了 —— 经典「打脸」时刻。",
    explanationEn: "Literally 'so fragrant'. As a meme: I swore I'd never do X, but now I love it. The classic 'eating one's words' moment.",
  },
  {
    id: "m5",
    prompt: "「打工人」指什么人？",
    promptEn: "Who does 「打工人」 refer to?",
    choices: [
      "建筑工人",
      "为生活上班赚钱的普通职员",
      "打架的人",
      "工头",
    ],
    correctIdx: 1,
    explanation: "「打工人」就是普通上班族对自己的自嘲称号 —— 比「员工」更亲切，比「社畜」更乐观。",
    explanationEn: "「Wage worker」 — a self-deprecating term for an everyday office employee. Less corporate than 员工, more upbeat than 社畜 (corporate slave).",
  },
  {
    id: "m6",
    prompt: "「凡尔赛」是哪种炫耀方式？",
    promptEn: "What style of bragging is 「凡尔赛」(Versailles)?",
    choices: [
      "直接说自己有钱",
      "假装抱怨来低调炫富",
      "在巴黎度假",
      "买名牌包",
    ],
    correctIdx: 1,
    explanation: "「凡尔赛文学」—— 假装抱怨来低调炫富。例：「老公又送我一辆 Cayenne，烦死了不知道开哪辆好。」",
    explanationEn: "Versailles literature — humble-bragging by disguising flexes as complaints. e.g. 'My husband bought me another Cayenne, ugh, which one do I drive today?'",
  },
  {
    id: "m7",
    prompt: "「绝绝子」是什么语气？",
    promptEn: "What is the tone of 「绝绝子」?",
    choices: [
      "非常糟糕",
      "极致的好/极致的赞",
      "马上要分手",
      "绝对不行",
    ],
    correctIdx: 1,
    explanation: "「绝绝子」(juéjuézi) —— 网络夸赞极品，「绝了」加「子」更可爱。例：「这条裙子绝绝子！」",
    explanationEn: "「Absolutely amazing」 — internet praise. 绝了 + 子 makes it cuter. 'This dress is so killer!'",
  },
  {
    id: "m8",
    prompt: "「emo」在中文网上指什么？",
    promptEn: "What does 「emo」 mean in Chinese internet slang?",
    choices: [
      "电子乐风格",
      "心情低落、伤感",
      "牙痛",
      "饿了",
    ],
    correctIdx: 1,
    explanation: "「emo」是英语 emotional 的缩写，中文网上指「忽然伤感、情绪低落」。例：「半夜又 emo 了。」",
    explanationEn: "Borrowed from English emo — but in Chinese internet usage means 'suddenly sad / in your feels'. e.g. 'I'm emo again at midnight.'",
  },
  {
    id: "m9",
    prompt: "「破防了」描述什么情绪？",
    promptEn: "What emotion does 「破防了」 describe?",
    choices: [
      "防守失败",
      "情绪/心理防线被击破，深受触动",
      "防晒霜没了",
      "门被打开了",
    ],
    correctIdx: 1,
    explanation: "「破防」原是游戏术语（破甲）。现在指：看了一段视频/文字，眼泪/情绪绷不住了。",
    explanationEn: "Originally a gaming term (breaking armor). Now means: 'My emotional defenses cracked'. Used when something hits you hard.",
  },
  {
    id: "m10",
    prompt: "「奥力给」是什么意思？",
    promptEn: "What does 「奥力给」 (àolìgěi) mean?",
    choices: [
      "意大利菜",
      "加油打气！冲！",
      "再见",
      "对不起",
    ],
    correctIdx: 1,
    explanation: "「奥力给」是搞笑主播喊的「加油」音译，相当于英文「Let's go!」满满的元气。",
    explanationEn: "「Let's go!」 — a goofy livestreamer catchphrase. Pure hype energy, equivalent to a roar of 'YEAH!'",
  },
];
