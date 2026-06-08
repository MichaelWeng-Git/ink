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

  // ── 25 modern (2022-2025) memes added per user "现在没有一个是能玩
  // 的". YYDS / 内卷 / 躺平 are now classics — these are the second
  // wave: 老六 / 显眼包 / 蚌埠住了 / 摆烂 / 拿捏 et al. that any 2024
  // young Chinese person uses daily.

  {
    id: "m11",
    prompt: "「老六」是什么意思？",
    promptEn: "What does 「老六」 mean?",
    choices: ["第六名", "阴险偷袭的人", "六十岁老人", "六月份的人"],
    correctIdx: 1,
    explanation: "源自游戏，指那种藏起来阴人、行动诡异的玩家。现在泛指做事让人猝不及防的 sneaky 角色。",
    explanationEn: "Game origin (CSGO-ish). Used for someone who hides and ambushes, or anyone who does something sneaky and unexpected.",
  },
  {
    id: "m12",
    prompt: "你朋友是「显眼包」是什么意思？",
    promptEn: "Your friend is a 「显眼包」 — meaning?",
    choices: ["很漂亮的包", "招人眼球的活宝", "穿着花哨", "出名的明星"],
    correctIdx: 1,
    explanation: "「显眼包」就是一群人里最闹的那个，自带 spotlight，干啥都引人注意，褒义偏多。",
    explanationEn: "The one in any group who steals the spotlight by being delightfully extra. Mostly affectionate.",
  },
  {
    id: "m13",
    prompt: "「蚌埠住了」是什么意思？",
    promptEn: "What does 「蚌埠住了」 mean?",
    choices: [
      "想去蚌埠玩",
      "绷不住要笑",
      "蚌埠没住的地方",
      "蚌埠的人受不了",
    ],
    correctIdx: 1,
    explanation: "「绷不住了」的谐音梗 —— 蚌埠（bèng bù，安徽地名）听起来像「绷不」。意思是笑得快崩盘。",
    explanationEn: "Homophone for 「绷不住了」(can't hold it in, i.e. laughing). 蚌埠 is a real city whose name sounds like \"hold-not\".",
  },
  {
    id: "m14",
    prompt: "「摆烂」是什么意思？",
    promptEn: "What does 「摆烂」 mean?",
    choices: [
      "卖烂掉的水果",
      "完全放弃努力",
      "整理东西",
      "假装睡觉",
    ],
    correctIdx: 1,
    explanation: "比躺平还彻底 —— 不仅不努力，主动让事情烂下去。\"I quit caring.\" 英文像 \"let it rot\"。",
    explanationEn: "Beyond 躺平. Don't just give up — actively let everything rot. \"Let it rot\" / \"I quit caring\".",
  },
  {
    id: "m15",
    prompt: "「拿捏」是什么意思？",
    promptEn: "What does 「拿捏」 mean in modern slang?",
    choices: [
      "用手抓",
      "完美掌握、把握住",
      "捏面团",
      "夹紧",
    ],
    correctIdx: 1,
    explanation: "「拿捏得死死的」 —— 完美吃准了某人/某事。\"I've got this nailed\" or \"I have them wrapped around my finger\"。",
    explanationEn: "\"I've nailed this\" / \"I have them wrapped around my finger\". Total mastery.",
  },
  {
    id: "m16",
    prompt: "看到搞笑视频，回复「绷不住了」是什么意思？",
    promptEn: "Replying 「绷不住了」 to a funny video means…",
    choices: [
      "我崩溃了",
      "我憋不住要笑",
      "鞋带绷断了",
      "受不了你",
    ],
    correctIdx: 1,
    explanation: "「绷」= 憋住、忍住。绷不住 = 笑得忍不住。蚌埠住了的本体。",
    explanationEn: "「绷」 = to hold in. 「绷不住」 = can't hold it in (laughing). The original phrase that 蚌埠住了 punned on.",
  },
  {
    id: "m17",
    prompt: "「离谱」是什么意思？",
    promptEn: "What does 「离谱」 mean?",
    choices: [
      "没有乐谱",
      "夸张到不可思议",
      "迷路了",
      "音乐跑调",
    ],
    correctIdx: 1,
    explanation: "字面是「偏离乐谱」，引申为「太夸张、超出常理」。「离大谱」是加强版。",
    explanationEn: "Literally \"off the score\" (sheet music). Means \"absurd / way out of normal range\". 「离大谱」 = even more so.",
  },
  {
    id: "m18",
    prompt: "「家人们谁懂啊」用在什么时候？",
    promptEn: "When do you say 「家人们谁懂啊」?",
    choices: [
      "请家人帮忙",
      "感叹大家都不会懂的痛/喜",
      "新年祝福",
      "家庭聚会",
    ],
    correctIdx: 1,
    explanation: "短视频开场白 —— 「家人们」= 粉丝/网友，「谁懂啊」= 你们懂这种感觉吗？引出一个共鸣的情绪。",
    explanationEn: "Short-video opener: 「fam, who else gets this?」 — used to set up a relatable feeling.",
  },
  {
    id: "m19",
    prompt: "「干饭人」是什么意思？",
    promptEn: "What is a 「干饭人」?",
    choices: ["农民", "吃饭吃得很猛的人", "饭店服务员", "做饭的人"],
    correctIdx: 1,
    explanation: "「干」= 猛干，「干饭」= 吃饭。「干饭人」就是吃货 + 战斗力强的版本，自称多于他称。",
    explanationEn: "「干」 (gàn) = to do something vigorously. 干饭 = eat. 干饭人 = someone who eats with passion. Mostly self-applied.",
  },
  {
    id: "m20",
    prompt: "「鸡娃」是什么意思？",
    promptEn: "What does 「鸡娃」 mean?",
    choices: [
      "小鸡崽",
      "拼命给孩子打鸡血、加补习",
      "鸡蛋娃娃",
      "鸡肉宝宝食品",
    ],
    correctIdx: 1,
    explanation: "「打鸡血」= 强行注射兴奋。「鸡娃」就是家长给孩子疯狂加码 —— 补习 + 兴趣班 + 比赛。",
    explanationEn: "From 「打鸡血」 (inject chicken blood for energy). 「鸡娃」 = aggressively pushing your kid with tutors / contests / classes.",
  },
  {
    id: "m21",
    prompt: "「996」是什么意思？",
    promptEn: "What does 「996」 refer to in Chinese work culture?",
    choices: [
      "电话号码",
      "9点上班9点下班一周6天",
      "996 元的工资",
      "996 年",
    ],
    correctIdx: 1,
    explanation: "互联网行业的「常态」工时 —— 早 9 晚 9 一周 6 天。马云说过「996 是福报」遭群嘲。",
    explanationEn: "Tech-industry \"norm\": 9am-9pm, 6 days a week. Jack Ma called it a \"blessing\" — the internet did NOT agree.",
  },
  {
    id: "m22",
    prompt: "「卷王」是什么意思？",
    promptEn: "What is a 「卷王」?",
    choices: [
      "卷面最大的人",
      "卷得最厉害的那个人",
      "卖卷子的老板",
      "纸卷专家",
    ],
    correctIdx: 1,
    explanation: "「卷王」= 内卷之王。班里那个永远学到最晚、考最高、还谦虚说没复习的人。",
    explanationEn: "「King of involution」 — the one who studies latest, scores highest, and humble-brags about \"not studying\".",
  },
  {
    id: "m23",
    prompt: "「小镇做题家」是什么意思？",
    promptEn: "What does 「小镇做题家」 mean?",
    choices: [
      "小镇里的数学老师",
      "靠刷题考出来的小地方学生",
      "卖题集的小贩",
      "小学生",
    ],
    correctIdx: 1,
    explanation: "出身小城镇、靠死磕考试上名校的学生 —— 会做题但社交/见识不足，自嘲意味。",
    explanationEn: "A student from a small town who grinds standardized-test exams into a top-tier college — book-smart but socially / culturally lagging. Self-deprecating.",
  },
  {
    id: "m24",
    prompt: "「大冤种」是什么意思？",
    promptEn: "What is a 「大冤种」?",
    choices: [
      "受冤枉的人",
      "被坑得很惨的傻瓜",
      "悲伤的人",
      "种树的工人",
    ],
    correctIdx: 1,
    explanation: "东北话来的「冤种」=「冤大头/傻冤」。「大冤种」就是被坑得明明白白还自掏腰包的人。",
    explanationEn: "From northeastern dialect. 「冤种」 = sucker / mark. 「大冤种」 = the BIG sucker who got played and paid for the privilege.",
  },
  {
    id: "m25",
    prompt: "「爷青回」是什么意思？",
    promptEn: "What does 「爷青回」 mean?",
    choices: [
      "爷爷青春回来",
      "我的青春回来了",
      "去看望爷爷",
      "青年来访",
    ],
    correctIdx: 1,
    explanation: "B站起源，「爷的青春回来了」 —— 看到老作品/老明星重出江湖时的怀旧弹幕。",
    explanationEn: "Bilibili-born. 「My youth is BACK」 — used when an old IP, star, or band makes a comeback. Pure nostalgia trigger.",
  },
  {
    id: "m26",
    prompt: "「退退退」是从哪里来的？",
    promptEn: "Where does 「退退退」 come from?",
    choices: [
      "考试退场",
      "一位大妈骂人的视频",
      "退役军人",
      "退货系统",
    ],
    correctIdx: 1,
    explanation: "2022 年大妈对人「退退退！」的吵架视频爆火，配合手势像驱鬼，现在用来「赶走」任何东西。",
    explanationEn: "From a viral 2022 video of an auntie shouting 「back off, back off, back off!」 with a hex-banishing gesture. Now used to \"shoo away\" anything bad.",
  },
  {
    id: "m27",
    prompt: "「我裂开了」表达什么？",
    promptEn: "What does 「我裂开了」 express?",
    choices: [
      "我受伤了",
      "我心态崩了/受不了了",
      "衣服破了",
      "我笑死了",
    ],
    correctIdx: 1,
    explanation: "字面是「我裂开」，引申为承受不住打击/震惊/无语 —— 心态裂了。",
    explanationEn: "Literally \"I'm cracking\". Means \"my mental state just broke\" — used for shock, frustration, or speechless disbelief.",
  },
  {
    id: "m28",
    prompt: "「阴阳怪气」是什么意思？",
    promptEn: "What does 「阴阳怪气」 mean?",
    choices: [
      "天气阴沉",
      "说话夹枪带棒、暗讽人",
      "性格古怪",
      "体质虚弱",
    ],
    correctIdx: 1,
    explanation: "表面客气，暗里讽刺。互联网最常见的「passive-aggressive」中文版。",
    explanationEn: "Surface-polite, secretly sarcastic. The Chinese equivalent of \"passive-aggressive\" — extremely common online.",
  },
  {
    id: "m29",
    prompt: "「电子布洛芬」是什么意思？",
    promptEn: "What is 「电子布洛芬」 (electronic ibuprofen)?",
    choices: [
      "网上买的药",
      "让人放松治愈的视频/内容",
      "智能药盒",
      "止痛 app",
    ],
    correctIdx: 1,
    explanation: "把治愈系内容（猫片、ASMR、收纳视频）比作止痛药 —— 数字时代的精神镇痛。",
    explanationEn: "Soothing content (cat vids, ASMR, organizing videos) compared to painkillers. Digital-age mental anesthesia.",
  },
  {
    id: "m30",
    prompt: "「早八人」是什么意思？",
    promptEn: "What is a 「早八人」?",
    choices: [
      "早睡早起的人",
      "早上 8 点上课/上班的人（疲惫）",
      "早班的工人",
      "起床气重",
    ],
    correctIdx: 1,
    explanation: "「早八」= 早上 8 点的课/班。「早八人」= 顶着黑眼圈赶早八的可怜大学生 / 打工人。",
    explanationEn: "「早八」 = 8am class or shift. 「早八人」 = the bleary-eyed crew who has to do 8am everything. Solidarity in suffering.",
  },
  {
    id: "m31",
    prompt: "「普信男」是什么意思？",
    promptEn: "What does 「普信男」 mean?",
    choices: [
      "普通信使",
      "条件普通却很自信的男人",
      "信教的男人",
      "普通话很标准",
    ],
    correctIdx: 1,
    explanation: "「普通 + 自信」 —— 杨笠脱口秀的爆梗。形容条件平平却莫名感觉良好的男性。",
    explanationEn: "「普通 (average) + 自信 (confident)」 — from comedian Yang Li's standup. A guy with mediocre prospects but bizarre self-confidence.",
  },
  {
    id: "m32",
    prompt: "「PUA」在中文里是什么意思？",
    promptEn: "What does 「PUA」 mean when Chinese people use it?",
    choices: [
      "搭讪追女生",
      "通过心理操控贬低对方",
      "Pick Up Artist 课程",
      "PUA 公司缩写",
    ],
    correctIdx: 1,
    explanation: "中文里彻底跑偏了 —— 不是约会术语，而是「精神控制 + 打压」的代名词，常用在职场（老板 PUA 员工）。",
    explanationEn: "Completely drifted from the English meaning. In Chinese, PUA = psychological manipulation / putting people down. Often workplace context (boss PUAs employee).",
  },
  {
    id: "m33",
    prompt: "「磕到了」是什么意思？",
    promptEn: "What does 「磕到了」 mean in fan culture?",
    choices: [
      "撞到桌子",
      "嗑 CP 嗑到甜",
      "磕到瓜子皮",
      "考试不及格",
    ],
    correctIdx: 1,
    explanation: "粉圈用语 —— 嗑 CP（couple）嗑出了那种甜上头的感觉。「磕到了」= shipping vibe achieved。",
    explanationEn: "Fan-circle. 「嗑 CP」 = ship a couple. 「磕到了」 = the shipping high just hit. Pure shipping fuel.",
  },
  {
    id: "m34",
    prompt: "「emo 了」是什么意思？",
    promptEn: "What does 「emo 了」 mean?",
    choices: [
      "听 emo 摇滚",
      "突然丧、心情低落",
      "化烟熏妆",
      "想睡觉",
    ],
    correctIdx: 1,
    explanation: "从英文 emotional 来，但在中文里特指「突然心情低谷」—— 加班到凌晨、看完伤感剧都可以 emo。",
    explanationEn: "From English \"emotional\". In Chinese specifically means a sudden mood crash — overworking, sad movies, anything can trigger \"emo了\".",
  },
  {
    id: "m35",
    prompt: "「真服了」(zhēn fú le) 在 2024 年的用法是什么？",
    promptEn: "「真服了」 in 2024 usage means…?",
    choices: [
      "真心佩服",
      "无语 / 受不了",
      "服药了",
      "穿衣服了",
    ],
    correctIdx: 1,
    explanation: "本来是「佩服」，现在反讽 —— 用在「我真服了你」时 100% 是无语 / 受不了。",
    explanationEn: "Originally meant \"truly impressed\". Now ironic — when someone says 「我真服了你」, they mean \"I can't with you\" / \"unbelievable\".",
  },
];
