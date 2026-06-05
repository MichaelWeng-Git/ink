export type HSKLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type Word = {
  hanzi: string;
  pinyin: string;
  english: string;
  hsk?: HSKLevel;
  example?: { hanzi: string; pinyin: string; english: string };
};

export type Lesson = {
  id: string;
  title: string;
  subtitle: string;
  hsk?: HSKLevel;
  words: Word[];
};

export type Grade = {
  number: number; // 1-9
  hanziNumeral: string; // 一, 二, 三...
  title: string; // English-facing
  chineseTitle: string; // 一年级
  tagline: string; // one-line theme
  intro: string; // longer paragraph
  lessons: Lesson[];
};

export const grades: Grade[] = [
  {
    number: 1,
    hanziNumeral: "一",
    title: "First Words",
    chineseTitle: "一年级",
    tagline: "Your first sounds, your first strokes.",
    intro:
      "Start here. The handful of words below are the ones every Mandarin speaker learned first — the foundation everything else stands on.",
    lessons: [
      {
        id: "hello",
        title: "Hello & Me",
        subtitle: "Your first ten words.",
        hsk: 1,
        words: [
          { hanzi: "你", pinyin: "nǐ", english: "you" },
          { hanzi: "好", pinyin: "hǎo", english: "good" },
          {
            hanzi: "你好",
            pinyin: "nǐ hǎo",
            english: "hello (lit. 'you good')",
            example: { hanzi: "你好！", pinyin: "Nǐ hǎo!", english: "Hello!" },
          },
          { hanzi: "我", pinyin: "wǒ", english: "I, me" },
          {
            hanzi: "我们",
            pinyin: "wǒ men",
            english: "we, us",
            example: { hanzi: "我们是朋友。", pinyin: "Wǒ men shì péng you.", english: "We are friends." },
          },
          {
            hanzi: "叫",
            pinyin: "jiào",
            english: "to be called",
            example: { hanzi: "我叫小明。", pinyin: "Wǒ jiào Xiǎo Míng.", english: "My name is Xiao Ming." },
          },
          {
            hanzi: "他",
            pinyin: "tā",
            english: "he, him",
            example: { hanzi: "他是医生。", pinyin: "Tā shì yī shēng.", english: "He is a doctor." },
          },
          {
            hanzi: "她",
            pinyin: "tā",
            english: "she, her",
            example: { hanzi: "她叫王丽。", pinyin: "Tā jiào Wáng Lì.", english: "Her name is Wang Li." },
          },
          {
            hanzi: "名字",
            pinyin: "míng zi",
            english: "name",
            example: { hanzi: "你叫什么名字？", pinyin: "Nǐ jiào shén me míng zi?", english: "What's your name?" },
          },
          {
            hanzi: "很",
            pinyin: "hěn",
            english: "very",
            example: { hanzi: "我很好。", pinyin: "Wǒ hěn hǎo.", english: "I'm well." },
          },
        ],
      },
      {
        id: "yes-no",
        title: "Yes & No",
        subtitle: "How to agree, deny, and reply.",
        hsk: 1,
        words: [
          {
            hanzi: "是",
            pinyin: "shì",
            english: "to be; yes",
            example: { hanzi: "我是学生。", pinyin: "Wǒ shì xué sheng.", english: "I am a student." },
          },
          { hanzi: "不", pinyin: "bù", english: "not" },
          {
            hanzi: "不是",
            pinyin: "bú shì",
            english: "no; is not",
            example: { hanzi: "我不是老师。", pinyin: "Wǒ bú shì lǎo shī.", english: "I'm not a teacher." },
          },
          {
            hanzi: "对",
            pinyin: "duì",
            english: "right, correct",
            example: { hanzi: "对，是这样。", pinyin: "Duì, shì zhè yàng.", english: "Right, that's how it is." },
          },
          { hanzi: "好的", pinyin: "hǎo de", english: "okay; alright" },
          {
            hanzi: "也",
            pinyin: "yě",
            english: "also, too",
            example: { hanzi: "我也是。", pinyin: "Wǒ yě shì.", english: "Me too." },
          },
          {
            hanzi: "都",
            pinyin: "dōu",
            english: "all, both",
            example: { hanzi: "我们都好。", pinyin: "Wǒ men dōu hǎo.", english: "We're all well." },
          },
          {
            hanzi: "有",
            pinyin: "yǒu",
            english: "to have",
            example: { hanzi: "我有书。", pinyin: "Wǒ yǒu shū.", english: "I have a book." },
          },
          {
            hanzi: "没有",
            pinyin: "méi yǒu",
            english: "don't have",
            example: { hanzi: "我没有钱。", pinyin: "Wǒ méi yǒu qián.", english: "I don't have money." },
          },
        ],
      },
      {
        id: "numbers",
        title: "Numbers 1–10",
        subtitle: "The bones of dates, prices, time.",
        hsk: 1,
        words: [
          { hanzi: "一", pinyin: "yī", english: "one" },
          { hanzi: "二", pinyin: "èr", english: "two" },
          { hanzi: "三", pinyin: "sān", english: "three" },
          { hanzi: "四", pinyin: "sì", english: "four" },
          { hanzi: "五", pinyin: "wǔ", english: "five" },
          { hanzi: "六", pinyin: "liù", english: "six" },
          { hanzi: "七", pinyin: "qī", english: "seven" },
          { hanzi: "八", pinyin: "bā", english: "eight" },
          { hanzi: "九", pinyin: "jiǔ", english: "nine" },
          { hanzi: "十", pinyin: "shí", english: "ten" },
        ],
      },
      {
        id: "family",
        title: "Family",
        subtitle: "The people closest to you.",
        hsk: 1,
        words: [
          {
            hanzi: "爸爸",
            pinyin: "bà ba",
            english: "father, dad",
            example: { hanzi: "我爸爸是医生。", pinyin: "Wǒ bà ba shì yī shēng.", english: "My dad is a doctor." },
          },
          {
            hanzi: "妈妈",
            pinyin: "mā ma",
            english: "mother, mom",
            example: { hanzi: "妈妈喝茶。", pinyin: "Mā ma hē chá.", english: "Mom drinks tea." },
          },
          { hanzi: "哥哥", pinyin: "gē ge", english: "older brother" },
          { hanzi: "姐姐", pinyin: "jiě jie", english: "older sister" },
          { hanzi: "弟弟", pinyin: "dì di", english: "younger brother" },
          { hanzi: "妹妹", pinyin: "mèi mei", english: "younger sister" },
          {
            hanzi: "家",
            pinyin: "jiā",
            english: "home, family",
            example: { hanzi: "我爱我家。", pinyin: "Wǒ ài wǒ jiā.", english: "I love my family." },
          },
          {
            hanzi: "孩子",
            pinyin: "hái zi",
            english: "child",
          },
          {
            hanzi: "爱",
            pinyin: "ài",
            english: "to love",
            example: { hanzi: "我爱你。", pinyin: "Wǒ ài nǐ.", english: "I love you." },
          },
          {
            hanzi: "和",
            pinyin: "hé",
            english: "and; with",
            example: { hanzi: "我和妹妹。", pinyin: "Wǒ hé mèi mei.", english: "Me and my younger sister." },
          },
        ],
      },
    ],
  },
  {
    number: 2,
    hanziNumeral: "二",
    title: "The World Around You",
    chineseTitle: "二年级",
    tagline: "Days, colors, body, and beasts.",
    intro:
      "Now that you can name yourself, name everything else. Concrete nouns first — they stick faster than abstractions.",
    lessons: [
      {
        id: "time",
        title: "Days & Time",
        subtitle: "Today, tomorrow, last week.",
        hsk: 1,
        words: [
          {
            hanzi: "今天",
            pinyin: "jīn tiān",
            english: "today",
            example: { hanzi: "今天很好。", pinyin: "Jīn tiān hěn hǎo.", english: "Today is good." },
          },
          {
            hanzi: "明天",
            pinyin: "míng tiān",
            english: "tomorrow",
            example: { hanzi: "明天见。", pinyin: "Míng tiān jiàn.", english: "See you tomorrow." },
          },
          { hanzi: "昨天", pinyin: "zuó tiān", english: "yesterday" },
          { hanzi: "现在", pinyin: "xiàn zài", english: "now" },
          { hanzi: "星期", pinyin: "xīng qī", english: "week" },
          { hanzi: "月", pinyin: "yuè", english: "month; moon" },
          { hanzi: "年", pinyin: "nián", english: "year" },
          { hanzi: "日", pinyin: "rì", english: "day; sun" },
          {
            hanzi: "时间",
            pinyin: "shí jiān",
            english: "time",
            example: { hanzi: "我没有时间。", pinyin: "Wǒ méi yǒu shí jiān.", english: "I don't have time." },
          },
          { hanzi: "小时", pinyin: "xiǎo shí", english: "hour" },
        ],
      },
      {
        id: "colors",
        title: "Colors",
        subtitle: "Every color you'll meet first.",
        hsk: 2,
        words: [
          {
            hanzi: "红",
            pinyin: "hóng",
            english: "red",
            example: { hanzi: "红茶很好喝。", pinyin: "Hóng chá hěn hǎo hē.", english: "Red tea (black tea) is delicious." },
          },
          { hanzi: "黄", pinyin: "huáng", english: "yellow" },
          { hanzi: "蓝", pinyin: "lán", english: "blue" },
          { hanzi: "绿", pinyin: "lǜ", english: "green" },
          { hanzi: "黑", pinyin: "hēi", english: "black" },
          { hanzi: "白", pinyin: "bái", english: "white" },
          {
            hanzi: "颜色",
            pinyin: "yán sè",
            english: "color",
            example: { hanzi: "你喜欢什么颜色？", pinyin: "Nǐ xǐ huan shén me yán sè?", english: "What color do you like?" },
          },
          { hanzi: "粉", pinyin: "fěn", english: "pink" },
          { hanzi: "灰", pinyin: "huī", english: "gray" },
          { hanzi: "紫", pinyin: "zǐ", english: "purple" },
        ],
      },
      {
        id: "body",
        title: "Body",
        subtitle: "Head to toe.",
        hsk: 2,
        words: [
          { hanzi: "头", pinyin: "tóu", english: "head" },
          { hanzi: "眼睛", pinyin: "yǎn jing", english: "eye" },
          { hanzi: "耳朵", pinyin: "ěr duo", english: "ear" },
          {
            hanzi: "嘴",
            pinyin: "zuǐ",
            english: "mouth",
            example: { hanzi: "她的嘴很红。", pinyin: "Tā de zuǐ hěn hóng.", english: "Her mouth is very red." },
          },
          { hanzi: "手", pinyin: "shǒu", english: "hand" },
          { hanzi: "脚", pinyin: "jiǎo", english: "foot" },
          { hanzi: "脸", pinyin: "liǎn", english: "face" },
          { hanzi: "鼻子", pinyin: "bí zi", english: "nose" },
          { hanzi: "牙", pinyin: "yá", english: "tooth" },
          { hanzi: "身体", pinyin: "shēn tǐ", english: "body" },
        ],
      },
      {
        id: "animals",
        title: "Animals",
        subtitle: "The first creatures children learn.",
        hsk: 2,
        words: [
          {
            hanzi: "猫",
            pinyin: "māo",
            english: "cat",
            example: { hanzi: "我的猫睡觉了。", pinyin: "Wǒ de māo shuì jiào le.", english: "My cat is sleeping." },
          },
          { hanzi: "狗", pinyin: "gǒu", english: "dog" },
          { hanzi: "鸟", pinyin: "niǎo", english: "bird" },
          { hanzi: "鱼", pinyin: "yú", english: "fish" },
          { hanzi: "马", pinyin: "mǎ", english: "horse" },
          { hanzi: "牛", pinyin: "niú", english: "cow" },
          { hanzi: "羊", pinyin: "yáng", english: "sheep" },
          { hanzi: "猪", pinyin: "zhū", english: "pig" },
          { hanzi: "鸡", pinyin: "jī", english: "chicken" },
        ],
      },
    ],
  },
  {
    number: 3,
    hanziNumeral: "三",
    title: "Daily Life",
    chineseTitle: "三年级",
    tagline: "Eat, drink, walk, study, sleep.",
    intro:
      "Verbs are where Mandarin starts to feel alive. Most are one syllable — short, sharp, easy to remember once you've heard them aloud.",
    lessons: [
      {
        id: "verbs",
        title: "Daily Verbs",
        subtitle: "Twelve things you do every day.",
        hsk: 1,
        words: [
          {
            hanzi: "吃",
            pinyin: "chī",
            english: "to eat",
            example: { hanzi: "我吃米饭。", pinyin: "Wǒ chī mǐ fàn.", english: "I eat rice." },
          },
          {
            hanzi: "喝",
            pinyin: "hē",
            english: "to drink",
            example: { hanzi: "他喝茶。", pinyin: "Tā hē chá.", english: "He drinks tea." },
          },
          {
            hanzi: "看",
            pinyin: "kàn",
            english: "to look, watch, read",
            example: { hanzi: "我看书。", pinyin: "Wǒ kàn shū.", english: "I'm reading a book." },
          },
          { hanzi: "听", pinyin: "tīng", english: "to listen" },
          { hanzi: "说", pinyin: "shuō", english: "to speak" },
          { hanzi: "走", pinyin: "zǒu", english: "to walk; to leave" },
          {
            hanzi: "睡觉",
            pinyin: "shuì jiào",
            english: "to sleep",
            example: { hanzi: "我要睡觉。", pinyin: "Wǒ yào shuì jiào.", english: "I want to sleep." },
          },
          { hanzi: "学习", pinyin: "xué xí", english: "to study" },
          { hanzi: "想", pinyin: "xiǎng", english: "to think; to want" },
          { hanzi: "做", pinyin: "zuò", english: "to do, to make" },
          { hanzi: "买", pinyin: "mǎi", english: "to buy" },
          { hanzi: "回", pinyin: "huí", english: "to return" },
        ],
      },
      {
        id: "food",
        title: "Food & Drink",
        subtitle: "What's on the table.",
        hsk: 2,
        words: [
          { hanzi: "米饭", pinyin: "mǐ fàn", english: "(cooked) rice" },
          { hanzi: "面条", pinyin: "miàn tiáo", english: "noodles" },
          { hanzi: "包子", pinyin: "bāo zi", english: "steamed bun" },
          {
            hanzi: "茶",
            pinyin: "chá",
            english: "tea",
            example: { hanzi: "请喝茶。", pinyin: "Qǐng hē chá.", english: "Please have some tea." },
          },
          { hanzi: "水", pinyin: "shuǐ", english: "water" },
          { hanzi: "牛奶", pinyin: "niú nǎi", english: "milk" },
          { hanzi: "鸡蛋", pinyin: "jī dàn", english: "egg" },
          {
            hanzi: "苹果",
            pinyin: "píng guǒ",
            english: "apple",
            example: { hanzi: "我喜欢吃苹果。", pinyin: "Wǒ xǐ huan chī píng guǒ.", english: "I like eating apples." },
          },
          { hanzi: "肉", pinyin: "ròu", english: "meat" },
          { hanzi: "菜", pinyin: "cài", english: "vegetable, dish" },
        ],
      },
      {
        id: "school",
        title: "At School",
        subtitle: "Classroom essentials.",
        hsk: 1,
        words: [
          {
            hanzi: "学校",
            pinyin: "xué xiào",
            english: "school",
            example: { hanzi: "学校在前面。", pinyin: "Xué xiào zài qián miàn.", english: "The school is up ahead." },
          },
          { hanzi: "老师", pinyin: "lǎo shī", english: "teacher" },
          { hanzi: "学生", pinyin: "xué sheng", english: "student" },
          {
            hanzi: "书",
            pinyin: "shū",
            english: "book",
            example: { hanzi: "这本书很好。", pinyin: "Zhè běn shū hěn hǎo.", english: "This book is good." },
          },
          { hanzi: "笔", pinyin: "bǐ", english: "pen" },
          { hanzi: "朋友", pinyin: "péng you", english: "friend" },
          { hanzi: "同学", pinyin: "tóng xué", english: "classmate" },
          { hanzi: "教室", pinyin: "jiào shì", english: "classroom" },
          { hanzi: "字", pinyin: "zì", english: "(written) character" },
          { hanzi: "汉语", pinyin: "hàn yǔ", english: "Chinese language" },
        ],
      },
    ],
  },
  {
    number: 4,
    hanziNumeral: "四",
    title: "Asking Questions",
    chineseTitle: "四年级",
    tagline: "What, who, where, how many, how.",
    intro:
      "The fastest way to keep a conversation going is to ask. Six question words will carry you through almost any small talk.",
    lessons: [
      {
        id: "question-words",
        title: "Question Words",
        subtitle: "The six that unlock conversation.",
        hsk: 1,
        words: [
          {
            hanzi: "什么",
            pinyin: "shén me",
            english: "what",
            example: { hanzi: "你叫什么？", pinyin: "Nǐ jiào shén me?", english: "What's your name?" },
          },
          { hanzi: "谁", pinyin: "shéi", english: "who" },
          { hanzi: "哪儿", pinyin: "nǎr", english: "where" },
          { hanzi: "几", pinyin: "jǐ", english: "how many (small numbers)" },
          { hanzi: "多少", pinyin: "duō shao", english: "how many / how much" },
          { hanzi: "怎么", pinyin: "zěn me", english: "how" },
        ],
      },
      {
        id: "polite",
        title: "Please & Thanks",
        subtitle: "The grease of every conversation.",
        hsk: 1,
        words: [
          { hanzi: "请", pinyin: "qǐng", english: "please" },
          { hanzi: "谢谢", pinyin: "xiè xie", english: "thank you" },
          { hanzi: "不客气", pinyin: "bú kè qi", english: "you're welcome" },
          { hanzi: "对不起", pinyin: "duì bu qǐ", english: "sorry" },
          { hanzi: "没关系", pinyin: "méi guān xi", english: "it's okay" },
          {
            hanzi: "再见",
            pinyin: "zài jiàn",
            english: "goodbye",
            example: { hanzi: "明天见，再见！", pinyin: "Míng tiān jiàn, zài jiàn!", english: "See you tomorrow, bye!" },
          },
        ],
      },
      {
        id: "this-that",
        title: "This, That, Here, There",
        subtitle: "Pointing at the world.",
        hsk: 1,
        words: [
          {
            hanzi: "这",
            pinyin: "zhè",
            english: "this",
            example: { hanzi: "这是我妈妈。", pinyin: "Zhè shì wǒ mā ma.", english: "This is my mom." },
          },
          { hanzi: "那", pinyin: "nà", english: "that" },
          { hanzi: "这儿", pinyin: "zhèr", english: "here" },
          { hanzi: "那儿", pinyin: "nàr", english: "there" },
          {
            hanzi: "哪",
            pinyin: "nǎ",
            english: "which",
            example: { hanzi: "哪个好？", pinyin: "Nǎ ge hǎo?", english: "Which one is good?" },
          },
          { hanzi: "哪儿", pinyin: "nǎr", english: "where" },
          { hanzi: "个", pinyin: "gè", english: "(general measure word)" },
        ],
      },
    ],
  },
  {
    number: 5,
    hanziNumeral: "五",
    title: "Going Places",
    chineseTitle: "五年级",
    tagline: "Directions, transport, the road ahead.",
    intro:
      "Movement words. Where things are, how you get there, and the small set of nouns you'll need at any station.",
    lessons: [
      {
        id: "directions",
        title: "Directions",
        subtitle: "Up, down, left, right — and 'inside'.",
        hsk: 1,
        words: [
          { hanzi: "上", pinyin: "shàng", english: "up; on" },
          { hanzi: "下", pinyin: "xià", english: "down; under" },
          { hanzi: "左", pinyin: "zuǒ", english: "left" },
          { hanzi: "右", pinyin: "yòu", english: "right" },
          { hanzi: "前", pinyin: "qián", english: "front; before" },
          { hanzi: "后", pinyin: "hòu", english: "back; after" },
          { hanzi: "里", pinyin: "lǐ", english: "inside" },
          { hanzi: "外", pinyin: "wài", english: "outside" },
        ],
      },
      {
        id: "transport",
        title: "Transport",
        subtitle: "How you'll get around.",
        hsk: 2,
        words: [
          { hanzi: "汽车", pinyin: "qì chē", english: "car" },
          { hanzi: "火车", pinyin: "huǒ chē", english: "train" },
          { hanzi: "飞机", pinyin: "fēi jī", english: "airplane" },
          { hanzi: "自行车", pinyin: "zì xíng chē", english: "bicycle" },
          { hanzi: "地铁", pinyin: "dì tiě", english: "subway" },
          { hanzi: "出租车", pinyin: "chū zū chē", english: "taxi" },
        ],
      },
      {
        id: "places",
        title: "Places in the City",
        subtitle: "Where you go on a normal day.",
        hsk: 2,
        words: [
          { hanzi: "饭店", pinyin: "fàn diàn", english: "restaurant" },
          { hanzi: "商店", pinyin: "shāng diàn", english: "shop" },
          { hanzi: "医院", pinyin: "yī yuàn", english: "hospital" },
          { hanzi: "公园", pinyin: "gōng yuán", english: "park" },
          {
            hanzi: "宾馆",
            pinyin: "bīn guǎn",
            english: "hotel",
            example: { hanzi: "我住在宾馆。", pinyin: "Wǒ zhù zài bīn guǎn.", english: "I'm staying in a hotel." },
          },
          { hanzi: "机场", pinyin: "jī chǎng", english: "airport" },
          { hanzi: "火车站", pinyin: "huǒ chē zhàn", english: "train station" },
          { hanzi: "超市", pinyin: "chāo shì", english: "supermarket" },
        ],
      },
    ],
  },
  {
    number: 6,
    hanziNumeral: "六",
    title: "Time & Schedule",
    chineseTitle: "六年级",
    tagline: "Hours, months, the rhythm of a year.",
    intro:
      "Telling time is mostly arithmetic plus three or four building blocks. Once you have these, you can plan a whole day.",
    lessons: [
      {
        id: "telling-time",
        title: "Telling Time",
        subtitle: "Hours, minutes, halves, quarters.",
        hsk: 1,
        words: [
          { hanzi: "点", pinyin: "diǎn", english: "o'clock" },
          { hanzi: "分", pinyin: "fēn", english: "minute" },
          { hanzi: "半", pinyin: "bàn", english: "half" },
          { hanzi: "早上", pinyin: "zǎo shang", english: "morning" },
          { hanzi: "中午", pinyin: "zhōng wǔ", english: "noon" },
          { hanzi: "晚上", pinyin: "wǎn shang", english: "evening" },
        ],
      },
      {
        id: "frequency",
        title: "How Often",
        subtitle: "Always, often, sometimes, never.",
        hsk: 3,
        words: [
          {
            hanzi: "经常",
            pinyin: "jīng cháng",
            english: "often",
            example: { hanzi: "我经常喝茶。", pinyin: "Wǒ jīng cháng hē chá.", english: "I often drink tea." },
          },
          { hanzi: "有时候", pinyin: "yǒu shí hou", english: "sometimes" },
          { hanzi: "总是", pinyin: "zǒng shì", english: "always" },
          { hanzi: "从来", pinyin: "cóng lái", english: "ever; never (with 不)" },
          { hanzi: "已经", pinyin: "yǐ jīng", english: "already" },
          { hanzi: "还", pinyin: "hái", english: "still; also" },
          { hanzi: "刚", pinyin: "gāng", english: "just (now)" },
        ],
      },
      {
        id: "seasons",
        title: "Seasons",
        subtitle: "Four words for the year.",
        hsk: 3,
        words: [
          { hanzi: "春", pinyin: "chūn", english: "spring" },
          { hanzi: "夏", pinyin: "xià", english: "summer" },
          { hanzi: "秋", pinyin: "qiū", english: "autumn" },
          { hanzi: "冬", pinyin: "dōng", english: "winter" },
          { hanzi: "季节", pinyin: "jì jié", english: "season" },
        ],
      },
    ],
  },
  {
    number: 7,
    hanziNumeral: "七",
    title: "Feelings & Health",
    chineseTitle: "七年级",
    tagline: "How you feel, how you say so.",
    intro:
      "Mandarin's emotion words are surprisingly literal — '高兴' is 'high-spirit', '难过' is 'hard-to-pass'. Learn the literal halves and the words almost teach themselves.",
    lessons: [
      {
        id: "emotions",
        title: "Emotions",
        subtitle: "Six states you feel every week.",
        hsk: 2,
        words: [
          {
            hanzi: "高兴",
            pinyin: "gāo xìng",
            english: "happy",
            example: { hanzi: "见到你很高兴。", pinyin: "Jiàn dào nǐ hěn gāo xìng.", english: "Nice to meet you." },
          },
          { hanzi: "难过", pinyin: "nán guò", english: "sad" },
          { hanzi: "累", pinyin: "lèi", english: "tired" },
          { hanzi: "饿", pinyin: "è", english: "hungry" },
          { hanzi: "渴", pinyin: "kě", english: "thirsty" },
          { hanzi: "困", pinyin: "kùn", english: "sleepy" },
        ],
      },
      {
        id: "health",
        title: "At the Doctor",
        subtitle: "The bare minimum for a clinic visit.",
        hsk: 3,
        words: [
          { hanzi: "医生", pinyin: "yī shēng", english: "doctor" },
          { hanzi: "医院", pinyin: "yī yuàn", english: "hospital" },
          { hanzi: "药", pinyin: "yào", english: "medicine" },
          { hanzi: "疼", pinyin: "téng", english: "to hurt; painful" },
          { hanzi: "感冒", pinyin: "gǎn mào", english: "to catch a cold" },
        ],
      },
      {
        id: "personality",
        title: "Personality",
        subtitle: "How you'd describe a friend.",
        hsk: 3,
        words: [
          {
            hanzi: "聪明",
            pinyin: "cōng míng",
            english: "clever",
            example: { hanzi: "她很聪明。", pinyin: "Tā hěn cōng míng.", english: "She's very clever." },
          },
          { hanzi: "认真", pinyin: "rèn zhēn", english: "serious, conscientious" },
          { hanzi: "热情", pinyin: "rè qíng", english: "warm, enthusiastic" },
          { hanzi: "安静", pinyin: "ān jìng", english: "quiet" },
          { hanzi: "害怕", pinyin: "hài pà", english: "afraid" },
          { hanzi: "舒服", pinyin: "shū fu", english: "comfortable" },
        ],
      },
    ],
  },
  {
    number: 8,
    hanziNumeral: "八",
    title: "Culture & Festivals",
    chineseTitle: "八年级",
    tagline: "What people celebrate, eat, and remember.",
    intro:
      "The proper nouns of Chinese life. Once you know these, news, menus, and conversations stop being a wall of unknown characters.",
    lessons: [
      {
        id: "festivals",
        title: "Festivals",
        subtitle: "The four holidays everyone knows.",
        hsk: 4,
        words: [
          { hanzi: "春节", pinyin: "chūn jié", english: "Spring Festival (Chinese New Year)" },
          { hanzi: "中秋节", pinyin: "zhōng qiū jié", english: "Mid-Autumn Festival" },
          { hanzi: "端午节", pinyin: "duān wǔ jié", english: "Dragon Boat Festival" },
          { hanzi: "元宵节", pinyin: "yuán xiāo jié", english: "Lantern Festival" },
        ],
      },
      {
        id: "food-culture",
        title: "Iconic Food",
        subtitle: "Order these without flinching.",
        hsk: 4,
        words: [
          { hanzi: "饺子", pinyin: "jiǎo zi", english: "dumplings" },
          { hanzi: "月饼", pinyin: "yuè bǐng", english: "mooncake" },
          { hanzi: "火锅", pinyin: "huǒ guō", english: "hot pot" },
          { hanzi: "烤鸭", pinyin: "kǎo yā", english: "roast duck" },
          { hanzi: "粽子", pinyin: "zòng zi", english: "sticky rice dumpling" },
        ],
      },
      {
        id: "places-china",
        title: "Places in China",
        subtitle: "The cities and rivers in every textbook.",
        hsk: 4,
        words: [
          { hanzi: "北京", pinyin: "Běi jīng", english: "Beijing" },
          { hanzi: "上海", pinyin: "Shàng hǎi", english: "Shanghai" },
          { hanzi: "中国", pinyin: "Zhōng guó", english: "China" },
          { hanzi: "长城", pinyin: "Cháng chéng", english: "Great Wall" },
          { hanzi: "黄河", pinyin: "Huáng hé", english: "Yellow River" },
          { hanzi: "长江", pinyin: "Cháng jiāng", english: "Yangtze River" },
          { hanzi: "首都", pinyin: "shǒu dū", english: "capital city" },
        ],
      },
    ],
  },
  {
    number: 9,
    hanziNumeral: "九",
    title: "Expressing Yourself",
    chineseTitle: "九年级",
    tagline: "Connect ideas, give opinions, sound natural.",
    intro:
      "By here, you've got nouns and verbs. Now learn the small words that string thoughts together — these are what separate fluent speakers from textbook ones.",
    lessons: [
      {
        id: "connectors",
        title: "Connectors",
        subtitle: "But, because, so, if.",
        hsk: 3,
        words: [
          { hanzi: "但是", pinyin: "dàn shì", english: "but" },
          { hanzi: "因为", pinyin: "yīn wèi", english: "because" },
          { hanzi: "所以", pinyin: "suǒ yǐ", english: "so, therefore" },
          { hanzi: "如果", pinyin: "rú guǒ", english: "if" },
          { hanzi: "虽然", pinyin: "suī rán", english: "although" },
          { hanzi: "而且", pinyin: "ér qiě", english: "moreover" },
        ],
      },
      {
        id: "opinion",
        title: "Opinions",
        subtitle: "How to say what you think.",
        hsk: 4,
        words: [
          {
            hanzi: "我觉得",
            pinyin: "wǒ jué de",
            english: "I feel / I think",
            example: { hanzi: "我觉得这个很好。", pinyin: "Wǒ jué de zhè ge hěn hǎo.", english: "I think this is good." },
          },
          { hanzi: "我认为", pinyin: "wǒ rèn wéi", english: "I believe (more formal)" },
          { hanzi: "也许", pinyin: "yě xǔ", english: "maybe, perhaps" },
          { hanzi: "当然", pinyin: "dāng rán", english: "of course" },
          { hanzi: "其实", pinyin: "qí shí", english: "actually" },
        ],
      },
      {
        id: "idioms",
        title: "Common Idioms",
        subtitle: "Set phrases that locals use without thinking.",
        hsk: 4,
        words: [
          {
            hanzi: "马马虎虎",
            pinyin: "mǎ ma hū hū",
            english: "so-so; careless",
            example: { hanzi: "我中文说得马马虎虎。", pinyin: "Wǒ zhōng wén shuō de mǎ ma hū hū.", english: "My Chinese is so-so." },
          },
          { hanzi: "一般", pinyin: "yì bān", english: "average; usually" },
          { hanzi: "差不多", pinyin: "chà bu duō", english: "almost; about the same" },
          { hanzi: "不好意思", pinyin: "bù hǎo yì si", english: "embarrassed; sorry" },
          { hanzi: "没办法", pinyin: "méi bàn fǎ", english: "no way (to do something)" },
          { hanzi: "加油", pinyin: "jiā yóu", english: "go for it (lit. 'add oil')" },
        ],
      },
    ],
  },
];

export function getGrade(n: number): Grade | undefined {
  return grades.find((g) => g.number === n);
}

export function getLesson(grade: number, lessonId: string): { grade: Grade; lesson: Lesson } | undefined {
  const g = getGrade(grade);
  if (!g) return undefined;
  const lesson = g.lessons.find((l) => l.id === lessonId);
  if (!lesson) return undefined;
  return { grade: g, lesson };
}

export function totalWords(): number {
  return grades.reduce((sum, g) => sum + g.lessons.reduce((s, l) => s + l.words.length, 0), 0);
}
