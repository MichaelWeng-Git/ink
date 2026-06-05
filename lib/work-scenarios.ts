// Work-sim scenarios. Each "shift" is a sequence of customers with rising
// difficulty: short orders early, multi-turn complaints late.
//
// Turn kinds:
//   - customer-text     plain message from the customer
//   - customer-voice    same, but the player should tap to hear it via TTS
//                       (text still shown for now; can hide later for harder mode)
//   - reply             three multiple-choice replies; one is the best fit

export type TurnKind = "customer-text" | "customer-voice" | "reply";

export type Choice = {
  text: string;
  pinyin?: string;
  correct: boolean;
  feedback?: string; // brief Chinese or English note when picked
};

export type Turn =
  | {
      kind: "customer-text";
      text: string;
      pinyin?: string;
      en?: string;
    }
  | {
      kind: "customer-voice";
      text: string;
      pinyin?: string;
      en?: string;
    }
  | {
      kind: "reply";
      prompt?: string; // optional instruction
      choices: Choice[];
    };

export type Customer = {
  id: string;
  name: string;
  avatarChar: string;
  avatarHue: number;
  channel: "phone" | "text" | "voice-msg";
  difficulty: 1 | 2 | 3 | 4 | 5;
  intro: string; // one-line situation, shown above chat
  turns: Turn[];
};

export type Shop = {
  id: string;
  name: string;
  blurb: string;
  hskLevel: 1 | 2 | 3 | 4;
  customers: Customer[];
};

// -------- Shift 1: 老王茶具铺 (HSK 1–2) --------

export const SHOP_LAOWANG: Shop = {
  id: "laowang",
  name: "老王茶具铺",
  blurb: "巷子口一家旧茶具铺。今天老王不在，你看店。",
  hskLevel: 1,
  customers: [
    // Customer 1 — easy: phone order, 2 reply turns
    {
      id: "wang-xiansheng",
      name: "王先生",
      avatarChar: "王",
      avatarHue: 200,
      channel: "phone",
      difficulty: 1,
      intro: "📞 电话来了 — 一位老顾客。",
      turns: [
        {
          kind: "customer-voice",
          text: "你好，我想买两个杯子。",
          pinyin: "Nǐ hǎo, wǒ xiǎng mǎi liǎng ge bēi zi.",
          en: "Hi, I'd like to buy two cups.",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "好的，要什么颜色？",
              pinyin: "Hǎo de, yào shén me yán sè?",
              correct: true,
              feedback: "稳。先问颜色，自然得很。",
            },
            {
              text: "我也想买杯子。",
              pinyin: "Wǒ yě xiǎng mǎi bēi zi.",
              correct: false,
              feedback: "你是店员，他才是顾客 😅",
            },
            {
              text: "对不起，没有了。",
              pinyin: "Duì bu qǐ, méi yǒu le.",
              correct: false,
              feedback: "别上来就劝退。",
            },
          ],
        },
        {
          kind: "customer-voice",
          text: "蓝色的。多少钱？",
          pinyin: "Lán sè de. Duō shǎo qián?",
          en: "Blue ones. How much?",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "一个二十块，两个四十。",
              pinyin: "Yī ge èr shí kuài, liǎng ge sì shí.",
              correct: true,
              feedback: "数字 + 量词 + 总价，到位。",
            },
            {
              text: "很便宜。",
              pinyin: "Hěn pián yi.",
              correct: false,
              feedback: "顾客问的是数字，不是评价。",
            },
            {
              text: "我不知道。",
              pinyin: "Wǒ bù zhī dào.",
              correct: false,
              feedback: "店员说「不知道」会丢生意。",
            },
          ],
        },
      ],
    },

    // Customer 2 — easy-mid: text chat, 3 reply turns
    {
      id: "li-taitai",
      name: "李太太",
      avatarChar: "李",
      avatarHue: 340,
      channel: "text",
      difficulty: 2,
      intro: "💬 微信消息 — 邻居家的李太太。",
      turns: [
        {
          kind: "customer-text",
          text: "你们今天开门吗？",
          pinyin: "Nǐ men jīn tiān kāi mén ma?",
          en: "Are you open today?",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "开的，到下午六点。",
              pinyin: "Kāi de, dào xià wǔ liù diǎn.",
              correct: true,
              feedback: "答 + 营业时间，主动一点。",
            },
            {
              text: "你猜。",
              pinyin: "Nǐ cāi.",
              correct: false,
              feedback: "顾客真的会走。",
            },
            {
              text: "明天开。",
              pinyin: "Míng tiān kāi.",
              correct: false,
              feedback: "她问的是今天。",
            },
          ],
        },
        {
          kind: "customer-text",
          text: "我想看看茶壶，紫砂的。",
          pinyin: "Wǒ xiǎng kàn kan chá hú, zǐ shā de.",
          en: "I'd like to see your teapots — the zisha clay ones.",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "好的，店里有几把，您几点来？",
              pinyin: "Hǎo de, diàn lǐ yǒu jǐ bǎ, nín jǐ diǎn lái?",
              correct: true,
              feedback: "确认 + 约时间。",
            },
            {
              text: "没有紫砂的。",
              pinyin: "Méi yǒu zǐ shā de.",
              correct: false,
              feedback: "茶具铺没紫砂？说不通。",
            },
            {
              text: "买杯子吧。",
              pinyin: "Mǎi bēi zi ba.",
              correct: false,
              feedback: "别替顾客做决定。",
            },
          ],
        },
        {
          kind: "customer-text",
          text: "下午三点左右。贵的我看不起。",
          pinyin: "Xià wǔ sān diǎn zuǒ yòu. Guì de wǒ kàn bu qǐ.",
          en: "Around 3 PM. Skip the pricey ones.",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "明白，我留两把便宜的给您看。",
              pinyin: "Míng bai, wǒ liú liǎng bǎ pián yi de gěi nín kàn.",
              correct: true,
              feedback: "听懂 + 行动。漂亮。",
            },
            {
              text: "便宜的不好。",
              pinyin: "Pián yi de bù hǎo.",
              correct: false,
              feedback: "别让顾客难堪。",
            },
            {
              text: "您再考虑考虑。",
              pinyin: "Nín zài kǎo lǜ kǎo lǜ.",
              correct: false,
              feedback: "她已经决定要来了。",
            },
          ],
        },
      ],
    },

    // Customer 3 — mid: voice message, longer listening
    {
      id: "xiao-zhang",
      name: "小张",
      avatarChar: "张",
      avatarHue: 60,
      channel: "voice-msg",
      difficulty: 3,
      intro: "🎙️ 一条 8 秒语音。先听完，再回。",
      turns: [
        {
          kind: "customer-voice",
          text: "上次买的那个茶壶，盖子有点松。我能换一个吗？",
          pinyin: "Shàng cì mǎi de nà ge chá hú, gài zi yǒu diǎn sōng. Wǒ néng huàn yí ge ma?",
          en: "The teapot I bought — the lid is a bit loose. Can I swap it?",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "可以换，您把茶壶带过来一下。",
              pinyin: "Kě yǐ huàn, nín bǎ chá hú dài guò lái yí xià.",
              correct: true,
              feedback: "答应 + 给个具体动作。",
            },
            {
              text: "不可以。",
              pinyin: "Bù kě yǐ.",
              correct: false,
              feedback: "老顾客别一口回绝。",
            },
            {
              text: "盖子松是您的问题。",
              pinyin: "Gài zi sōng shì nín de wèn tí.",
              correct: false,
              feedback: "甩锅。差评预定。",
            },
          ],
        },
        {
          kind: "customer-voice",
          text: "今天能去吗？我下班晚。",
          pinyin: "Jīn tiān néng qù ma? Wǒ xià bān wǎn.",
          en: "Can I come today? I get off late.",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "店开到六点，您六点前到就行。",
              pinyin: "Diàn kāi dào liù diǎn, nín liù diǎn qián dào jiù xíng.",
              correct: true,
              feedback: "给清楚时间窗口。",
            },
            {
              text: "今天不行。",
              pinyin: "Jīn tiān bù xíng.",
              correct: false,
              feedback: "你之前刚答应换。",
            },
            {
              text: "您先睡一觉。",
              pinyin: "Nín xiān shuì yí jiào.",
              correct: false,
              feedback: "🤨",
            },
          ],
        },
      ],
    },

    // Customer 4 — mid-hard: bulk order with delivery
    {
      id: "zhou-jingli",
      name: "周经理",
      avatarChar: "周",
      avatarHue: 280,
      channel: "phone",
      difficulty: 4,
      intro: "📞 一个公司订单。注意数量和送货地址。",
      turns: [
        {
          kind: "customer-voice",
          text: "我们公司明天开会，要二十套茶杯。能送到吗？",
          pinyin: "Wǒ men gōng sī míng tiān kāi huì, yào èr shí tào chá bēi. Néng sòng dào ma?",
          en: "We have a meeting tomorrow, need 20 cup sets. Can you deliver?",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "可以送，请说一下地址和几点到。",
              pinyin: "Kě yǐ sòng, qǐng shuō yí xià dì zhǐ hé jǐ diǎn dào.",
              correct: true,
              feedback: "答应 + 一次问清两个关键信息。",
            },
            {
              text: "二十套太多了。",
              pinyin: "Èr shí tào tài duō le.",
              correct: false,
              feedback: "大单子别推走。",
            },
            {
              text: "不送，您自己来取。",
              pinyin: "Bù sòng, nín zì jǐ lái qǔ.",
              correct: false,
              feedback: "明天开会还自己来取？",
            },
          ],
        },
        {
          kind: "customer-voice",
          text: "朝阳区建国路三号，明早九点前。",
          pinyin: "Cháo yáng qū Jiàn guó lù sān hào, míng zǎo jiǔ diǎn qián.",
          en: "Chaoyang District, 3 Jianguo Road, before 9 AM tomorrow.",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "记下了，建国路三号，九点前送到。",
              pinyin: "Jì xià le, Jiàn guó lù sān hào, jiǔ diǎn qián sòng dào.",
              correct: true,
              feedback: "复述确认，不会送错。",
            },
            {
              text: "九点太早。",
              pinyin: "Jiǔ diǎn tài zǎo.",
              correct: false,
              feedback: "你是送货的，他是付钱的。",
            },
            {
              text: "好。",
              pinyin: "Hǎo.",
              correct: false,
              feedback: "太短，回头送错就糟了。",
            },
          ],
        },
        {
          kind: "customer-voice",
          text: "一共多少钱？我们要发票。",
          pinyin: "Yí gòng duō shǎo qián? Wǒ men yào fā piào.",
          en: "How much total? We need a receipt.",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "一千二百块，发票我让老王明早带过去。",
              pinyin: "Yì qiān èr bǎi kuài, fā piào wǒ ràng Lǎo Wáng míng zǎo dài guò qù.",
              correct: true,
              feedback: "总价 + 发票安排，专业。",
            },
            {
              text: "发票没有。",
              pinyin: "Fā piào méi yǒu.",
              correct: false,
              feedback: "公司单据没发票？退单。",
            },
            {
              text: "钱明天再说。",
              pinyin: "Qián míng tiān zài shuō.",
              correct: false,
              feedback: "甲方会觉得你不靠谱。",
            },
          ],
        },
      ],
    },

    // Customer 5 — hard: complaint with negotiation
    {
      id: "chen-nushi",
      name: "陈女士",
      avatarChar: "陈",
      avatarHue: 10,
      channel: "phone",
      difficulty: 5,
      intro: "📞 不太开心的语气。耐心听。",
      turns: [
        {
          kind: "customer-voice",
          text: "我昨天买的茶具，回家一看少了一个茶杯。这怎么解释？",
          pinyin: "Wǒ zuó tiān mǎi de chá jù, huí jiā yí kàn shǎo le yí ge chá bēi. Zhè zěn me jiě shì?",
          en: "I bought a set yesterday — found a cup missing at home. How do you explain?",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "对不起，是我们的问题。我马上查一下。",
              pinyin: "Duì bu qǐ, shì wǒ men de wèn tí. Wǒ mǎ shàng chá yí xià.",
              correct: true,
              feedback: "先认错，再行动。",
            },
            {
              text: "不可能，我们都数过的。",
              pinyin: "Bù kě néng, wǒ men dōu shǔ guò de.",
              correct: false,
              feedback: "硬刚顾客 = 投诉升级。",
            },
            {
              text: "您自己丢的吧？",
              pinyin: "Nín zì jǐ diū de ba?",
              correct: false,
              feedback: "💀",
            },
          ],
        },
        {
          kind: "customer-voice",
          text: "我没空再跑一趟。能送过来吗？",
          pinyin: "Wǒ méi kòng zài pǎo yí tàng. Néng sòng guò lái ma?",
          en: "I don't have time to come back. Can you deliver it?",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "可以的，今天下午就给您送过去。",
              pinyin: "Kě yǐ de, jīn tiān xià wǔ jiù gěi nín sòng guò qù.",
              correct: true,
              feedback: "解决 + 给时间。她会息怒。",
            },
            {
              text: "送货要加钱。",
              pinyin: "Sòng huò yào jiā qián.",
              correct: false,
              feedback: "明明是你们漏装的。",
            },
            {
              text: "明天吧。",
              pinyin: "Míng tiān ba.",
              correct: false,
              feedback: "她已经不耐烦了，越拖越糟。",
            },
          ],
        },
        {
          kind: "customer-voice",
          text: "好，那再送我一包茶叶赔我时间，行不行？",
          pinyin: "Hǎo, nà zài sòng wǒ yì bāo chá yè péi wǒ shí jiān, xíng bu xíng?",
          en: "Fine — then throw in some tea to make up for the trouble, OK?",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "好的，送您一包，下午一起到。",
              pinyin: "Hǎo de, sòng nín yì bāo, xià wǔ yì qǐ dào.",
              correct: true,
              feedback: "成本不大，老顾客留住了。",
            },
            {
              text: "茶叶不能送。",
              pinyin: "Chá yè bù néng sòng.",
              correct: false,
              feedback: "省了一包茶，丢了一个客。",
            },
            {
              text: "您要什么茶？",
              pinyin: "Nín yào shén me chá?",
              correct: false,
              feedback: "她还没说同意，你别替老王做主又问细节。",
            },
          ],
        },
        {
          kind: "customer-voice",
          text: "谢谢。下次给老王问好。",
          pinyin: "Xiè xie. Xià cì gěi Lǎo Wáng wèn hǎo.",
          en: "Thanks. Say hi to Old Wang for me.",
        },
        {
          kind: "reply",
          choices: [
            {
              text: "一定，您慢走。",
              pinyin: "Yí dìng, nín màn zǒu.",
              correct: true,
              feedback: "收尾礼貌，挂电话的标配。",
            },
            {
              text: "好。",
              pinyin: "Hǎo.",
              correct: false,
              feedback: "太冷淡。",
            },
            {
              text: "不用谢。",
              pinyin: "Bú yòng xiè.",
              correct: false,
              feedback: "她在告别，不是道谢。",
            },
          ],
        },
      ],
    },
  ],
};

export const SHOPS: Shop[] = [SHOP_LAOWANG];

export function getShop(id: string): Shop | undefined {
  return SHOPS.find((s) => s.id === id);
}
