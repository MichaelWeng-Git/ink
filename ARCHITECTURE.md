# Ink · 架构文档

> 这是一份**完整的功能结构 + 数据布局**索引。每个功能写明：**在哪儿、存什么、怎么跑、怎么改**。

---

## 0 · 技术栈与项目原则

- **Framework**: Next.js 16.x (App Router, Turbopack dev)
- **UI**: React 19 + Tailwind v4 (CSS variables via `@theme inline`)
- **持久化**: 主要靠 `localStorage`（每个系统一个 key）；Supabase 用于**多人房间** + **手写打分** + **跨设备进度同步**
- **AI/语音**: OpenAI (Whisper + GPT for Mò Mò) + browser SpeechRecognition / SpeechSynthesis
- **设计语言**: 墨水 + 蜂蜜调色 + 厚 3D 阴影 + 大字 + 朱砂/翡翠/天青/紫梅/杏黄/妃红/青蓝/苍绿/古铜 9 级主题色

⚠️ Next.js 这版**和你训练数据里的不一样**：API、约定、文件结构可能都变了。改之前先看 `node_modules/next/dist/docs/`。

---

## 1 · App 路由总览（`app/`）

| 路径 | 文件 | 作用 |
|---|---|---|
| `/` | `app/page.tsx` | 落地页 / 首页（含 HomeRedirector） |
| `/today` | `app/today/page.tsx` | **核心主页** —— 问候 + 多人入口 + 错题本 + 当前 HSK 路径 |
| `/words` | `app/words/page.tsx` | 9 级 HSK 卡片 + placement test 入口 |
| `/words/hsk/[level]` | `app/words/hsk/[level]/page.tsx` | 单级完整课程路径 |
| `/grade/[grade]/[lesson]` | `app/grade/.../page.tsx` | 一节课的答题 session（含 HSK 5-9 的 auto-pack） |
| `/challenge` | `app/challenge/page.tsx` | 每日挑战面板：Hero + 赛季奖牌橱 + 排行榜 + 日历 + 奖牌墙 |
| `/challenge/play` | `app/challenge/play/page.tsx` | 60 秒速通游戏 |
| `/room/[code]` | `app/room/[code]/page.tsx` | 多人房间（lobby → 游戏 → 结算）|
| `/duel` | `app/duel/page.tsx` | 卡牌对战（单机 vs bot，匹配段位）|
| `/momo` | `app/momo/page.tsx` | 全屏 Mò Mò 聊天 |
| `/work` | `app/work/page.tsx` | 模拟店铺打工 |
| `/mistakes` | `app/mistakes/page.tsx` | 错题本 |
| `/profile` | `app/profile/page.tsx` | 中文力卡 + 收藏入口（Words/Medals/Leaderboard/Duel/Settings/About）|
| `/settings` | `app/settings/page.tsx` | **地区选择** + API key + 进度导入导出 |
| `/scenarios` | `app/scenarios/page.tsx` | 情景对话 |
| `/stories` | `app/stories/page.tsx` | 小故事阅读 |
| `/news` | `app/news/page.tsx` | 简新闻阅读 |
| `/read` | `app/read/page.tsx` | 通用阅读器 |
| `/chat` | `app/chat/page.tsx` | AI 对话练习 |
| `/decks` | `app/decks/page.tsx` | HSK 牌组浏览 |
| `/practice/*` | `app/practice/` | 拼音、声调等专项 |
| `/about`, `/changelog` | — | 静态页 |

### API 路由（`app/api/`）
| 路径 | 作用 |
|---|---|
| `/api/momo` | 聊天对话（OpenAI） |
| `/api/tts` | 文本转语音（OpenAI TTS，结果缓存到 Supabase Storage） |
| `/api/score` | 手写汉字打分 |
| `/api/rooms` | POST → 创建多人房间，返回 6 位房号 |
| `/api/rooms/[code]` | GET 房间状态 / POST 动作（join/start/score/leave） |

---

## 2 · 核心数据存储（`localStorage`）

每个系统一个 key，命名空间统一前缀 `ink.` 或 `mandarin.`：

| Key | 类型 | 描述 |
|---|---|---|
| `mandarin.progress.v1` | `Progress` | **主进度** —— 单词 SRS、课程、quiz、错题本、活跃日 |
| `ink.placement.v1` | `Placement` | 当前解锁的 HSK 等级（1-9） |
| `ink.challenge.runs.v1` | `ChallengeRun[]` | 每日挑战所有跑过的记录 |
| `ink.challenge.badges.v1` | `Badge[]` | 奖牌（去重：同 date+type+level 留最佳 rank） |
| `ink.work.v1` | `WorkState` | 打工状态：班次、小费、星数、顾客回访记录 |
| `ink.momo.thread.v1` | `Turn[]` | Mò Mò 聊天历史（最多 30 turn） |
| `ink.duel.v1` | `DuelState` | 卡牌对战段位、历史 |
| `ink.mandarin-score.snapshots.v1` | `Snapshot[]` | 中文力分数每日快照（用于周变化） |
| `ink.region.v1` | `RegionId` | 用户选的地区（影响中文力 target line） |
| `ink.onboarding.v1` | `OnboardingState` | 引导完成状态 + 目标 + 显示名 |
| `ink.tts.hq` | `"1"` / `null` | 是否启用高质量 TTS |
| `han.device-id` | `string` | UUID（用于 multiplayer + handwriting 防刷） |
| `han.display-name` | `string` | 用户昵称 |
| `mandarin.api-key` | `string` | 用户自带 OpenAI key（可选） |

---

## 3 · 功能详细结构

### 3.1 HSK 课程（1-9 级）

**核心文件**
- `lib/curriculum.ts` — 主题型课程数据（`grades`，含 HSK 1-4 的真实 lesson）
- `lib/hsk-decks.ts` — 每级独立词组（HSK 1-9，约 70-150 词/级）
- `lib/hsk-courses.ts` — **枢纽**：把 grades + decks 合并成 9 个 Course

**数据形态**
```ts
HSKLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
HSKCourseLevel = 同上

Word = { hanzi, pinyin, english, hsk?, example? }
Lesson = { id, title, subtitle, hsk?, words: Word[] }
Grade = { number, hanziNumeral, title, chineseTitle, lessons: Lesson[] }
HSKCourse = { level, chineseLabel, tagline, units: HSKUnit[], totalLessons, totalWords }
```

**关键机制：自动补全 lesson 包（HSK 5-9）**

HSK 5-9 在 `grades` 没有 lesson，由 `buildAutoUnit(level)` 把对应 deck 切成 **10 词一组的 Pack**：
- 合成 grade 号 = `100 + level`（避开真实 grade 1-9）
- lesson id = `pack-${level}-${idx}`
- 路由 `/grade/105/pack-5-1` 走 `findAutoLesson()` 兜底

**HSK 等级配色**（`globals.css` + `lib/hsk-courses.ts`）

| 级 | 名字 | 主色 | tagline |
|---|---|---|---|
| 1 | 一级 · Beginner I | cinnabar 朱砂 | 你好 · 150 essentials |
| 2 | 二级 · Beginner II | jade 翡翠 | 再见 · 300 words |
| 3 | 三级 · Intermediate I | sky 天青 | 怎么样 · 600 words |
| 4 | 四级 · Intermediate II | plum 紫梅 | 其实 · 1200 words |
| 5 | 五级 · Advanced I | apricot 杏黄 | 然而 · Read newspapers |
| 6 | 六级 · Advanced II | rose 妃红 | 毕竟 · Novels, debates |
| 7 | 七级 · Proficient I | ocean 青蓝 | 鉴于 · Academic prose |
| 8 | 八级 · Proficient II | forest 苍绿 | 倘若 · Classical echoes |
| 9 | 九级 · Mastery | bronze 古铜 | 斐然 · Near-native |

---

### 3.2 进度追踪（SRS + 错题本）

**`lib/progress.ts`** —— SM-2 SRS

```ts
Progress = {
  words: Record<hanzi, WordState>  // SM-2 状态
  lessons: Record<key, LessonState>
  quizzes: Record<key, QuizState>
  mistakes: Record<hanzi, MistakeEntry>  // 错题本
  activity: Record<dateKey, count>       // 每日活跃计数
  last?: { grade, lesson }               // 最后学的课
}

WordState = { rating, ts, reps, ease, interval, due }  // SM-2
MistakeEntry = { misses, recoveries, lastMiss }
```

**SRS 核心**：`stepSm2(prev, rating)` 调整 ease/interval/due
- `rating: "good"` → reps++, interval 增长
- `rating: "again"` → reps=0, interval=0（同 session 再考）

**错题本自动捕获**：
- `rateWord(h, "again")` → `mistakes[h].misses++`, recoveries=0
- `rateWord(h, "good")` 且已在错题本 → `recoveries++`
- 连续 2 次 recovery → 从错题本毕业（`RECOVERY_TARGET = 2`）

**关键导出**
- `rateWord(hanzi, rating)` — 评一张卡
- `lessonMastery(words, quizKey?)` — 一节课的掌握率
- `dueWords(seenHanzi?)` — 到期复习
- `knownCount()` — 已掌握字数
- `logMistake(h)` / `mistakeList()` / `mistakeCount()`
- `useProgress(selector)` — React hook

---

### 3.3 等级解锁与 Placement Test

**`lib/placement.ts`** —— 极简存储 `{ unlocked: HSKCourseLevel }`

**`components/PlacementTest.tsx`** —— Duolingo 风全屏遮罩（React Portal 到 `document.body`）
- 10 题 = **4 词义 + 3 拼音 + 3 听音**（shuffle 顺序）
- 3 颗心，答错扣心 + 抖动 + 写入错题本
- 通过 → `unlockLevel(level)` 并触发 `ink:placement` 事件
- 失败 → 提示再来一次

**题型** (`QKind`)
- `meaning` — 汉字+拼音 → 选英文
- `pinyin` — 仅汉字 → 选拼音（不剧透）
- `listen` — 大圆 🔊 按钮 → 选汉字（自动播放）

---

### 3.4 中文力 · Mandarin Power

**`lib/mandarin-score.ts`** —— 0-3200 单一数值

```ts
total = vocab(≤1500) + accuracy(≤400) + streak(≤200) + level(≤900) + consistency(≤200)
```

- vocab: words rated "good" 且 reps≥2 的数量
- accuracy: 最近 20 个 quiz 平均分 × 4
- streak: 连续打卡天数（最多 200）
- level: HSK 解锁等级 × 100（max 900）
- consistency: 30 天内活跃天数 × 7（max 200）

**同级 cohort 基准**（正态分布，标准差 140-240）：
- HSK 1: 均 450 | 4: 1550 | 7: 2400 | 9: 2800

**地区目标线**（如选了地区）：在进度条上**朱砂色竖线**显示，下方"+47/-200"显示离 target 的距离。

**`components/MandarinScore.tsx`** 在 `/profile` 页顶部。

---

### 3.5 地区参照系

**`lib/regions.ts`** —— 21 个地区/考试体系（含 🇸🇬 高华 / 普华、🇺🇸 AP、🇬🇧 GCSE/A-Level、🇫🇷 Bac、🇩🇪 Abitur、🇯🇵 中検、🇰🇷 HSK、IB HL、Heritage、母语、自学等）

每条 `Region` 含：
- `flag` · `name { zh, en }` · `exam` · `targetHSK` · `targetScore`（中文力 scale）· `blurb`

**存储**：`localStorage["ink.region.v1"] = RegionId`，事件 `ink:region`

**入口**：`/settings` 顶部 `RegionPicker`（含搜索框）

---

### 3.6 每日挑战 + 奖牌系统

**`lib/daily-challenge.ts`**
```ts
ChallengeType = "vocab" | "reading" | "writing" | "mixed"

ROTATION[星期几] = 一周 7 天的轮换类型
ChallengeRun = { date, type, level, score, accuracy, elapsedMs, completedAt }
Badge = { date, type, level, rank: 1|2|3, score }
```

**轮换表**
| 周 | 类型 |
|---|---|
| 日 | mixed |
| 一/四 | vocab |
| 二/五 | reading |
| 三/六 | writing |

**`lib/challenge-game.ts`** —— 题目生成
- `nextExercise(type, level)` 返回 ChoiceExercise 或 TypeExercise
- type "vocab" → meaning; "reading" → cloze (例句填空); "writing" → 拼写拼音; "mixed" → 三种随机
- `rankFromScore(score)`：≥90=1金 / ≥70=2银 / ≥50=3铜

**`components/DailyChallengeGame.tsx`** —— 60 秒速通
- 倒计时（最后 10 秒变红）
- 答对：连击+1，🔥 ≥2 显示
- 答错：扣 3 秒 + 抖动 + 写错题本
- 时间到 → 评分 → `saveRun` + `saveBadge`（去重：同日+同 type+同 level 留 rank 最佳）

**奖牌去重逻辑**（关键防刷）：
```
saveBadge: 若 (date,type,level) 已有 → 仅当新 rank 更高才替换
```

---

### 3.7 赛季奖牌系统 ⭐ 重点

**`lib/seasons.ts`** —— 12 个主题循环（30 天/季）

每季 `SeasonTheme`:
- `motif` 1 字汉字（桃/雨/茶/莲/蝉/桂/枫/月/露/梅/雪/灯）
- `name { zh, en }`
- `color` 主题色名
- `blurb` 一句诗

每枚奖牌**永久打上当季的"墨章"** —— 章=主题汉字，金/银/铜边圈在外。过期再也拿不到。

**三套 Set 奖**（`SetBonus`，赛季内解锁）：
| Id | 名字 | 条件 |
|---|---|---|
| `trifecta` 🎩 | 三连环 | 当季金 vocab + 金 reading + 金 writing |
| `seven-day` 🔥 | 七日不辍 | 当季连续 7 天有任意奖牌 |
| `champion` 👑 | 季冠 | 当季任一类型 ≥4 枚金 |

**核心 API**
- `seasonOfDate(date)` → season number（基于 SEASON_EPOCH 2026-01-01）
- `themeForSeason(n)` → SeasonTheme
- `statsForSeason(n)` → 数量 + bonus 进度
- `allEarnedSeasons()` → 历史拿过奖牌的赛季列表

**UI**: `components/SeasonMedalCase.tsx` 在 `/challenge` 顶部
- 大号印章 + 金银铜计数
- 3 个 Set 奖卡（带进度条）
- 横向滚动 strip 显示当季所有奖牌
- 下拉切换历史季

---

### 3.8 多人房间（Kahoot-style）

**Supabase tables**（`supabase/multiplayer.sql`）
```sql
rooms (code PK, host_device, level, type, status, started_at, created_at)
room_players (room_code FK, device_id, display_name, score, correct, finished_at, joined_at)
```

**API**
- `POST /api/rooms` body `{ hostDevice, level, type }` → `{ code: "123456" }`（8 次 collision retry）
- `GET /api/rooms/[code]` → 房间 + players 列表
- `POST /api/rooms/[code]` 动作:
  - `action: "join"` `{ deviceId, displayName }`
  - `action: "start"` `{ deviceId }` (only host)
  - `action: "score"` `{ deviceId, score, correct }`
  - `action: "leave"` `{ deviceId }`

**客户端流**（`components/RoomFlow.tsx`）

```
Loading → NotFound? → NamePrompt → Lobby → GameView → Waiting → Results
                                  ↑                              │
                                  └──────────── re-enter ────────┘
```

- **1.5s 轮询**拿房间状态
- Lobby: Kahoot 大房号（128px）+ 玩家卡牌（主持人朱砂"主"印 / 玩家翡翠"入"印）+ 大号开始按钮
- Game: 60s 速通（复用 `nextExercise`）
- Results: 🥇🥈🥉 podium + 其他玩家列表

**入口**：`/today` 页 `MultiplayerEntry` —— Host / Join 卡片

---

### 3.9 卡牌对战（单机 vs bot）

**`lib/duel-*.ts`**
- `duel-tier.ts` — 段位系统（Bronze III → Ink），LP 计算
- `duel-bot.ts` — bot 生成（按段位调难度）
- `duel-modes.ts` — 3 个 mode（pinyin / idiom-1 / idiom-2）
- `duel-leaderboard.ts` — 周榜（**目前返回空数组**，等多人后端）
- `duel-data.ts` — 卡牌库（成语 + 拼音对照）

**`components/DuelRoot.tsx`** 三相机：
- **Lobby**（含完整 page chrome + 段位卡 + mode 选择 + 历史 + 周榜）
- **Match**（**锁屏，h-100dvh + flex flex-col + overflow-hidden** —— 不滚动）
  - Score bar / OpponentHand / Timer / Card on table（flex-1 居中）/ Hand
- **Result** 战报

**机制**：7 round，每轮选一张字牌，对手 bot 同时出牌，比对错 + 速度，输赢算 LP 加减。

---

### 3.10 模拟店铺打工

**`lib/work-scenarios.ts`** —— 店铺 + 顾客 + 对话脚本
```ts
Shop = { id, name, blurb, hskLevel, customers: Customer[] }
Customer = { id, name, channel: "phone"|"text"|"voice-msg", difficulty, intro, turns: Turn[] }
Turn = customer-text | customer-voice | reply（reply 含 4 个 Choice）
```

**`lib/work-state.ts`**
```ts
WorkState = {
  totalShifts, totalTips, totalStars, totalCorrect, totalReplies, bestStarsInOneShift,
  shops: { [shopId]: ShopProgress },
  lastShiftAt
}
ShopProgress = { shifts, totalTips, bestStars, customerVisits: Record<custId, CustomerHistory> }
CustomerHistory = { visits, bestStars, lastStars }  // 老熟客标识来源
```

**`components/WorkSession.tsx`** 流程：intro → chat → customer-done → shift-done
- **语音支持**：phone / voice-msg 类型自动开麦，浏览器 `webkitSpeechRecognition`，匹配 best choice
- 答对每个 reply turn → 加 tips（基于 customer difficulty）
- **老熟客**：visits ≥ 2 显示朱砂 "N×" 角标 + 「老熟客」标签

**入口**：`/today` 上现在没有（之前的 WorkShopEntry 已移除），`/challenge` 还在用，可访问 `/work`

---

### 3.11 Mò Mò 墨墨（AI 聊天）

**`components/MomoChat.tsx`** —— 主聊天组件，支持 `compact` prop（用于浮窗模式）

**`components/MomoFloatingButton.tsx`** —— 右下角浮窗
- 关闭：64×64 圆形 InkBuddy 按钮（在 `/momo` 页隐藏避免重复）
- 打开：桌面 400×640 浮窗 / 手机全屏，顶部 `↗ Full` 跳全屏 + ✕ 关闭，**Esc 也能关**
- 全屏入口：`/momo` 路由

**功能**
- 语音输入（按住麦克风，zh-CN）
- TTS 回播（`/api/tts` 优先，SpeechSynthesis 兜底）
- 心情系统：happy / curious / thinking / sleepy / playful（影响 InkBuddy 颜色 + mood）
- 最多 30 turn 历史，存 `ink.momo.thread.v1`
- HSK level（来自 placement）传给后端，AI 按等级调难度

---

### 3.12 引导（Onboarding）

**`lib/onboarding.ts`**
```ts
OnboardingState = {
  goal: "exam"|"travel"|"family"|"curiosity"|"other"
  minutesPerDay: 5|10|20|30
  displayName: string
  completedAt: number
}
```

**未来可加**：region（地区选择搬进 onboarding 第一步）

---

## 4 · 主题色 / 调色板

**`app/globals.css`** — 14 套语义色，每套有 `--x` / `--x-soft` / `--x-deep`：

| Token | 含义 | 用在 |
|---|---|---|
| `--cinnabar` 朱砂蜂蜜 | 警示、错误、热色 / 主色 | HSK 1, 错题本, 题号 |
| `--jade` 翡翠 | 成功、正确 | HSK 2, 答对 |
| `--apricot` 杏黄 | 高亮、金色 | HSK 5, 阶段提醒 |
| `--sky` 天青 | 信息、平静 | HSK 3, daily-reading |
| `--plum` 紫梅 | 强调、变化 | HSK 4, 打工 |
| `--rose` 妃红 | 季节、温暖 | HSK 6, 桃花季 |
| `--ocean` 青蓝 | 学术、深邃 | HSK 7, 莲/雪季 |
| `--forest` 苍绿 | 文学、沉稳 | HSK 8, 蝉季 |
| `--bronze` 古铜 | 大师、收藏 | HSK 9, 灯季 |

每色都有 dark mode 对应。Tailwind 配置在 `@theme inline` 块。

---

## 5 · 关键事件

`window.dispatchEvent(new Event(...))` 用来让多个组件跨距离同步：

| 事件 | 触发者 | 监听者 |
|---|---|---|
| `mandarin:progress` | `progress.ts/write()` | `useProgress` hook、leaderboard 等 |
| `ink:placement` | `unlockLevel()` | ActiveCoursePath、VocabLevels、MandarinScore |
| `ink:work` | `recordShift()` | WorkShopEntry、/work |
| `ink:region` | `writeRegion()` | MandarinScore |
| `ink:onboarding` | `saveOnboarding()` | 引导组件 |
| `ink:duel` | duel state writes | DuelRoot |

---

## 6 · Supabase 后端

**`supabase/schema.sql`** — handwriting + tts + user_progress
**`supabase/multiplayer.sql`** — rooms + room_players

**Storage buckets**: `handwriting` (public), `tts` (public, 缓存合成音频)

**环境变量** (`.env.local`):
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

新格式 `sb_publishable_*` / `sb_secret_*` 跟传统 JWT key 都支持。

---

## 7 · 组件层级速查

**顶级容器**（`/today` 为例）
```
HomePage
├── TodayHeader (greeting + InkBuddy)
├── MultiplayerEntry (Host / Join)
├── InkPearls (week activity dots)
├── MistakeBankBanner (conditional)
└── ActiveCoursePath
    └── HSKCoursePath
        └── UnitBlock × N
            └── LessonNode × N
```

**`/profile`**
```
ProfileHub
├── MandarinScore (中文力卡)
└── Tile × 6 (Words / Medals / Leaderboard / Duel / Settings / About)
```

**`/challenge`**
```
ChallengePage
├── ChallengeHero (Done/Gold/Silver/Bronze + Start)
├── SeasonMedalCase ⭐ 赛季奖牌橱
├── WorkShopEntry (店铺入口)
├── TodayLeaderboard (空榜状态)
├── ChallengeCalendar (30 天热力)
└── MedalWall (按类型分组的奖牌墙)
```

---

## 8 · 怎么扩展

### 加一个新 HSK 级（例：HSK 10）
1. `curriculum.ts` 把 `HSKLevel` 加 `10`
2. `hsk-courses.ts` 把 `HSKCourseLevel` 加 `10` + COURSE_META 加配置 + hskCourses 数组加 `buildCourse(10)`
3. `hsk-decks.ts` 加 `w10` helper + 新 deck
4. `placement.ts` 校验数组加 `10`
5. `mandarin-score.ts` COHORT 加 `10: { mean, sd }`
6. `globals.css` 加新颜色 token + `@theme inline` 注册
7. 所有 `LEVEL_TINT` / `TINTS` / `PILL_TINT` 加一行
8. `/words/hsk/[level]/page.tsx` 校验数组加 `10`

### 加一种新题型
1. `lib/challenge-game.ts` 加新 `GameExercise` 子类型 + builder
2. `components/DailyChallengeGame.tsx` ChoiceCard / TypeCard 加渲染分支
3. （可选）`components/PlacementTest.tsx` 加新 QKind

### 加一个新地区
1. `lib/regions.ts` 在 `REGIONS` 数组 push 一项 + `RegionId` union 加 id

### 加一个新赛季主题
1. `lib/seasons.ts` `THEMES` 数组扩展（注意：当前 12 是循环长度，加多了循环周期变长）

### 加一种新 Set 奖
1. `lib/seasons.ts` `statsForSeason` 内部添加新 bonus 计算 → push 到 `bonuses: SetBonus[]`
2. UI 自动渲染（`BonusTile` 通用）

---

## 9 · 已知未完工 / TODO

- 多人房间需要 `.env.local` + 跑过 `supabase/multiplayer.sql` 才能用
- 真实跨用户排行榜还在等多人后端（目前 `fakeStandingsFor` + `generateLeaderboard` 返回空，UI 显示"空榜"）
- Onboarding 没接区域选择（用户必须主动去 `/settings`）
- 卡牌对战多人版还没做（目前都是 vs bot）
- HSK 5-9 是 70-80 词的精选样本，不是官方全词表
- HSK 5-9 没有 example 例句，所以 reading-cloze 题目对这些级别可能落回 meaning 题
- 笔顺 / 写作 / 真听写还没接进 daily challenge

---

## 10 · 文件总览

```
app/                  # Next 路由
  api/                # /api/rooms, /api/momo, /api/tts, /api/score
  challenge/          # 每日挑战
  duel/               # 卡牌对战
  grade/[grade]/[lesson]/  # 课程 session
  momo/               # 全屏聊天
  mistakes/           # 错题本
  profile/            # 个人页
  room/[code]/        # 多人房间
  settings/           # 设置 + 地区
  today/              # 主页
  words/              # HSK 浏览
  work/               # 打工
  ...

components/
  ActiveCoursePath, HSKCoursePath, HSKCourses, VocabLevels   # HSK 路径
  PlacementTest                                              # 测验
  MandarinScore                                              # 中文力卡
  RegionPicker                                               # 地区
  MistakeBank, MistakeBankBanner                             # 错题本
  ChallengeHero, SeasonMedalCase, MedalWall, ChallengeCalendar, TodayLeaderboard
  DailyChallengeGame                                         # 速通游戏
  DuelRoot                                                   # 卡牌对战
  MultiplayerEntry, RoomFlow                                 # 多人
  MomoChat, MomoFloatingButton                               # 聊天
  WorkSession, WorkShopEntry                                 # 打工
  InkBuddy, InkMotifs, InkSplash, HomeLogo                   # 视觉
  TodayHeader, InkPearls                                     # 主页装饰
  HeaderNav, MobileNav                                       # 导航
  ...

lib/
  curriculum.ts            # grades + Word/Lesson types
  hsk-decks.ts             # 9 级独立词组
  hsk-courses.ts           # HSK 课程合成 + auto-pack
  progress.ts              # 主进度 + SRS + 错题本
  placement.ts             # 等级解锁
  mandarin-score.ts        # 中文力分数
  regions.ts               # 地区参照
  daily-challenge.ts       # 挑战 + 奖牌
  challenge-game.ts        # 速通题型
  seasons.ts               # 赛季主题 + Set 奖 ⭐
  duel-*.ts                # 卡牌对战
  work-state.ts, work-scenarios.ts  # 打工
  onboarding.ts            # 引导
  device.ts                # 设备 ID + 昵称
  supabase.ts              # 客户端 + admin client
  speak.ts                 # TTS 统一接口
  pinyin.ts                # 声调拆分、染色
  all-words.ts             # 全字 lookup
  ...

supabase/
  schema.sql               # 主表（submissions / votes / user_progress）
  multiplayer.sql          # rooms / room_players
  SETUP.md
```

---

最后修改 · 这份文档随着代码动，改了功能记得来同步。
