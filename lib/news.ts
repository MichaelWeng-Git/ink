// Daily news at your HSK level. Stories are original short pieces written
// for this app — slice-of-life vignettes, not real news events. New stories
// rotate by date so each day reads differently.

import type { HSKLevel } from "@/lib/curriculum";

export type NewsItem = {
  id: string;
  title: string;
  titleEn: string;
  hsk: 1 | 2 | 3 | 4;
  body: string;          // Chinese paragraph, 4-6 sentences
  bodyEn: string;        // English translation
  tag: string;           // short topic tag in Chinese
};

const STORIES: NewsItem[] = [
  // ===== HSK 1 — short, present tense, daily life =====
  {
    id: "h1-park",
    title: "周末的公园",
    titleEn: "A weekend in the park",
    hsk: 1,
    tag: "生活",
    body: "今天天气很好。我和朋友去公园。我们吃苹果，喝水。公园里人很多。有人跑步，有人看书。我很开心。",
    bodyEn:
      "The weather is great today. I went to the park with a friend. We ate apples and drank water. There were a lot of people — some running, some reading. I had a really nice time.",
  },
  {
    id: "h1-cat",
    title: "她家有一只猫",
    titleEn: "Her family has a cat",
    hsk: 1,
    tag: "动物",
    body: "我朋友家有一只猫。这只猫很小，毛是白色的。它喜欢吃鱼。早上它在桌子上睡觉。我们都很喜欢它。",
    bodyEn:
      "My friend's family has a cat. The cat is small, with white fur. It loves eating fish. In the mornings it sleeps on the table. We all love it.",
  },
  {
    id: "h1-tea",
    title: "一杯热茶",
    titleEn: "A cup of hot tea",
    hsk: 1,
    tag: "茶",
    body: "今天很冷。我去茶馆喝茶。老板说他的茶很好。我喝了一杯。茶很热，也很香。我喜欢这家茶馆。",
    bodyEn:
      "It's cold today. I went to a tea house for tea. The owner said his tea is great. I had a cup — hot and fragrant. I like this tea house.",
  },

  // ===== HSK 2 — adds time / quantities / simple opinions =====
  {
    id: "h2-class",
    title: "新学期开始了",
    titleEn: "The new term starts",
    hsk: 2,
    tag: "学校",
    body: "今天是开学的第一天。我们班来了一个新同学，是从北京来的。老师让大家自己介绍。我有点紧张，但还是说了几句。同学们都很友好，我很快就放松了。",
    bodyEn:
      "Today was the first day of class. A new student joined — she's from Beijing. The teacher asked everyone to introduce themselves. I was a little nervous but managed a few sentences. Everyone was friendly and I relaxed quickly.",
  },
  {
    id: "h2-online",
    title: "网上买的衣服",
    titleEn: "Clothes I bought online",
    hsk: 2,
    tag: "购物",
    body: "上周我在网上买了一件外套。今天到了，颜色比照片里深一点。试了一下，大小正好。一共一百八十块，我觉得不贵。下次还想再买一件别的颜色。",
    bodyEn:
      "Last week I ordered a jacket online. It arrived today — the color is a little darker than the photo. I tried it on; the size is just right. 180 yuan total, which I think is fair. I'd like to buy another color next time.",
  },
  {
    id: "h2-subway",
    title: "新的地铁线",
    titleEn: "The new subway line",
    hsk: 2,
    tag: "城市",
    body: "城里今天开了一条新的地铁线。早上我去坐了一次。从家到公司比以前快了十分钟。车上人不太多，座位也干净。听说下个月还会有一条新线。",
    bodyEn:
      "A new subway line opened in the city today. I took it this morning. It cut my commute by ten minutes. The train wasn't crowded and the seats were clean. They say another line opens next month.",
  },

  // ===== HSK 3 — adds opinions, longer sentences, abstract topics =====
  {
    id: "h3-coffee",
    title: "为什么年轻人都在喝咖啡",
    titleEn: "Why young people are all drinking coffee",
    hsk: 3,
    tag: "趋势",
    body: "最近几年，咖啡店在中国的城市里越开越多。年轻人下班之后喜欢去坐一坐，聊聊天或者用电脑工作。一杯咖啡三十块左右，有人觉得贵，但更多人觉得这是一种生活方式。茶馆少了，咖啡店多了，城市的味道也在悄悄变化。",
    bodyEn:
      "Coffee shops have multiplied in Chinese cities over the past few years. Young people stop in after work to chat or use their laptops. A cup runs about 30 yuan — some find it pricey, but most see it as a lifestyle. Tea houses are quieter, coffee shops are louder, and the texture of the city is shifting in small ways.",
  },
  {
    id: "h3-bike",
    title: "共享单车又回来了",
    titleEn: "Shared bikes are back",
    hsk: 3,
    tag: "交通",
    body: "前几年共享单车特别火，后来出问题，街上的车少了很多。今年春天，几家公司又开始放新车，颜色比以前还多。有人说这种方式方便又便宜，也有人担心管理跟不上。我自己骑了几次，感觉确实比走路快不少。",
    bodyEn:
      "Bike-sharing exploded years ago, ran into problems, and largely disappeared. This spring a few companies are rolling out new bikes in even more colors. Some say it's cheap and convenient; others worry the management can't keep up. I've ridden a few times — it really is faster than walking.",
  },
  {
    id: "h3-spring",
    title: "春节回家的票",
    titleEn: "Train tickets home for Spring Festival",
    hsk: 3,
    tag: "节日",
    body: "每年春节前，买火车票都是一场小战争。今年票一开卖，几分钟就没了。我朋友打算从上海回老家，他试了三天才买到一张。听说今年坐高铁的人比飞机的人还多。回家这件事，再难也得回。",
    bodyEn:
      "Every year before Spring Festival, getting a train ticket is a small war. This year they sold out within minutes. My friend, headed home from Shanghai, tried for three days before snagging one. They say more people are taking the high-speed rail than flying. However hard it gets, going home is non-negotiable.",
  },

  // ===== HSK 4 — opinion-piece register, abstract nouns, structure =====
  {
    id: "h4-ai",
    title: "AI 助手会让我们变懒吗",
    titleEn: "Will AI assistants make us lazy?",
    hsk: 4,
    tag: "科技",
    body: "现在很多人上班离不开 AI 助手了。写邮件、做表格、整理资料，几秒钟就能完成。有人担心长期下去，我们自己思考的能力会下降。也有人觉得，工具只是工具，关键在于怎么用。其实每一次新技术出现，人们都会有同样的担心，最后我们都会找到新的平衡。",
    bodyEn:
      "AI assistants have become part of how many people work — emails, spreadsheets, research, done in seconds. Some worry that over time our own ability to think will atrophy. Others argue a tool is just a tool, and what matters is how you use it. Every new technology brings the same anxiety, and we usually find a new equilibrium in the end.",
  },
  {
    id: "h4-pets",
    title: "宠物医院越开越多",
    titleEn: "Pet hospitals are everywhere now",
    hsk: 4,
    tag: "宠物",
    body: "这两年，城市里的宠物医院越开越多，价格也越来越高。一次普通检查可能要五六百块，做手术可能上万。年轻人愿意花这些钱，因为宠物对他们来说就是家人。这种变化让医疗行业看到了新的机会，但也带来了新问题——比如医生不够，质量参差不齐。",
    bodyEn:
      "Pet hospitals have multiplied in cities over the past two years, and prices have climbed with them. A routine check-up can run 500-600 yuan; surgery, ten thousand. Young people are willing to spend it because pets are family to them. The medical sector sees opportunity — but also new problems: a shortage of vets, uneven quality of care.",
  },
  {
    id: "h4-uni",
    title: "在网上读完一个学位",
    titleEn: "Finishing a degree online",
    hsk: 4,
    tag: "教育",
    body: "现在不少大学开了完全线上的课程，毕业证和普通学生的一样。这种方式特别适合一边工作一边想读书的人。有人说线上学习不够认真，缺少课堂上的交流。但也有研究发现，认真的学生在哪里都能学好。也许真正的问题不是方式，而是动机。",
    bodyEn:
      "Plenty of universities now offer fully-online programs, awarding the same diploma as on-campus students. It's ideal for people who want to study while working. Critics say online learning lacks classroom rigor and connection. But studies suggest motivated students do well anywhere. Maybe the real variable isn't the format — it's the motivation.",
  },
];

function daysSinceEpoch(d: Date = new Date()): number {
  return Math.floor(d.getTime() / 86_400_000);
}

/**
 * Pick today's news at the requested HSK level. Rotates by date so each day
 * shows a different story; cycles back when the pool runs out.
 */
export function getTodaysNews(level: HSKLevel, d: Date = new Date()): NewsItem | null {
  const pool = STORIES.filter((s) => s.hsk === level);
  if (pool.length === 0) return null;
  const idx = daysSinceEpoch(d) % pool.length;
  return pool[idx];
}

/**
 * Get all news available for that HSK level (used for the archive / "more" list).
 */
export function listNews(level: HSKLevel): NewsItem[] {
  return STORIES.filter((s) => s.hsk === level);
}

export function getNewsById(id: string): NewsItem | null {
  return STORIES.find((s) => s.id === id) ?? null;
}

export function formatNewsDate(d: Date = new Date()): string {
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
