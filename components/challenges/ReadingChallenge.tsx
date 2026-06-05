"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  computeScore,
  saveRun,
  saveBadge,
  fakeStandingsFor,
  todayKey,
} from "@/lib/daily-challenge";

const TARGET_MS = 120_000;

type Passage = {
  hanzi: string;
  english: string;
  questions: { q: string; choices: string[]; answer: number }[];
};

// Curated short passages per HSK level. Hand-written so they only use
// vocabulary at that level; rotated by date so today's passage is the same
// for everyone on the same level (== fair leaderboard).
const PASSAGES: Record<number, Passage[]> = {
  1: [
    {
      hanzi:
        "今天是星期一。我七点起床。我喝水，吃饭。我去学校。学校很大。我有很多朋友。我喜欢学校。",
      english:
        "Today is Monday. I get up at 7. I drink water and eat. I go to school. The school is big. I have many friends. I like school.",
      questions: [
        {
          q: "今天是哪一天？(What day is it?)",
          choices: ["Sunday", "Monday", "Wednesday", "Friday"],
          answer: 1,
        },
        {
          q: "我几点起床？(What time do I get up?)",
          choices: ["6", "7", "8", "9"],
          answer: 1,
        },
        {
          q: "学校怎么样？(How is the school?)",
          choices: ["small", "big", "old", "new"],
          answer: 1,
        },
      ],
    },
    {
      hanzi:
        "我有一个妹妹。她五岁。她很可爱。我爱她。妈妈说她长得像我。我们都喜欢吃苹果。",
      english:
        "I have a younger sister. She is 5. She is cute. I love her. Mom says she looks like me. We both like eating apples.",
      questions: [
        {
          q: "妹妹几岁？(How old is the sister?)",
          choices: ["3", "5", "7", "9"],
          answer: 1,
        },
        {
          q: "妈妈说她长得像谁？",
          choices: ["mom", "dad", "me", "grandma"],
          answer: 2,
        },
        {
          q: "她们喜欢吃什么？",
          choices: ["bread", "rice", "apples", "noodles"],
          answer: 2,
        },
      ],
    },
  ],
  2: [
    {
      hanzi:
        "上个星期天，我和朋友去公园了。天气很好，不冷也不热。我们走了很久，也聊了很多。回家以后，我觉得很开心。",
      english:
        "Last Sunday, I went to the park with a friend. The weather was great, neither cold nor hot. We walked a long time and talked a lot. After getting home, I felt happy.",
      questions: [
        {
          q: "我什么时候去公园？",
          choices: ["yesterday", "last Sunday", "today", "tomorrow"],
          answer: 1,
        },
        {
          q: "天气怎么样？",
          choices: ["rainy", "cold", "neither cold nor hot", "snowy"],
          answer: 2,
        },
        {
          q: "回家以后我觉得怎么样？",
          choices: ["tired", "sad", "happy", "angry"],
          answer: 2,
        },
      ],
    },
  ],
  3: [
    {
      hanzi:
        "他从小就喜欢画画。爸爸妈妈觉得画画没有用，让他学数学。他听话，但每天晚上还是偷偷画一张画。十年后，他成了一个有名的画家。",
      english:
        "He loved drawing since he was little. His parents thought drawing was useless and made him study math. He obeyed, but every night he still secretly drew one picture. Ten years later, he became a famous painter.",
      questions: [
        {
          q: "爸爸妈妈想让他学什么？",
          choices: ["drawing", "math", "music", "Chinese"],
          answer: 1,
        },
        {
          q: "他每天晚上做什么？",
          choices: ["study math", "watch TV", "draw secretly", "sleep early"],
          answer: 2,
        },
        {
          q: "十年后他成了什么？",
          choices: ["doctor", "teacher", "painter", "writer"],
          answer: 2,
        },
      ],
    },
  ],
  4: [
    {
      hanzi:
        "随着城市的发展，很多人离开了家乡。他们到大城市找工作，租房子，努力生活。每年春节他们才回一次家。父母在门口等着，眼里都是泪水。",
      english:
        "With the development of cities, many people have left their hometowns. They go to big cities to find work, rent homes, and work hard. Only at Spring Festival do they return home once a year. Their parents wait at the door, eyes full of tears.",
      questions: [
        {
          q: "他们为什么离开家乡？",
          choices: ["to study", "to find work", "to travel", "to visit family"],
          answer: 1,
        },
        {
          q: "他们多久回一次家？",
          choices: ["every month", "every week", "once a year", "never"],
          answer: 2,
        },
        {
          q: "父母在门口怎么样？",
          choices: ["smiling", "angry", "crying", "sleeping"],
          answer: 2,
        },
      ],
    },
  ],
};

function pickPassage(level: number): Passage {
  const list = PASSAGES[level] ?? PASSAGES[1];
  // Deterministic by date so everyone at a given level reads the same one today
  const k = todayKey();
  let seed = 0;
  for (const c of k) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  return list[seed % list.length];
}

export default function ReadingChallenge({
  level = 1,
  onComplete,
}: {
  level?: number;
  onComplete?: (score: number) => void;
}) {
  const passage = useMemo(() => pickPassage(level), [level]);
  const [reading, setReading] = useState(true);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const startedAt = useRef(Date.now());
  const finishedRun = useRef(false);

  const elapsedMs = done ? Date.now() - startedAt.current : 0;
  const { score, accuracy } = done
    ? computeScore(correct, passage.questions.length, elapsedMs, TARGET_MS)
    : { score: 0, accuracy: 0 };

  useEffect(() => {
    if (!done || finishedRun.current) return;
    finishedRun.current = true;
    const date = todayKey();
    saveRun({
      date,
      type: "reading",
      level,
      score,
      accuracy,
      elapsedMs,
      completedAt: Date.now(),
    });
    const standings = fakeStandingsFor(date, level, "reading");
    const combined = [...standings, { name: "you", score }].sort(
      (a, b) => b.score - a.score,
    );
    const rank = combined.findIndex((s) => s.name === "you") + 1;
    if (rank >= 1 && rank <= 3) {
      saveBadge({
        date,
        type: "reading",
        level,
        rank: rank as 1 | 2 | 3,
        score,
      });
    }
    onComplete?.(score);
  }, [done, level, score, accuracy, elapsedMs, onComplete]);

  const choose = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const q = passage.questions[qIdx];
    if (idx === q.answer) setCorrect((c) => c + 1);
    setTimeout(() => {
      if (qIdx + 1 < passage.questions.length) {
        setQIdx(qIdx + 1);
        setPicked(null);
      } else {
        setDone(true);
      }
    }, 600);
  };

  if (done) {
    const date = todayKey();
    const standings = fakeStandingsFor(date, level, "reading");
    const combined = [...standings, { name: "you", score }].sort(
      (a, b) => b.score - a.score,
    );
    const myRank = combined.findIndex((s) => s.name === "you") + 1;

    return (
      <div className="fade-up">
        <div className="text-[11px] uppercase tracking-[0.22em] text-jade-deep font-bold mb-3">
          Done · 完成
        </div>
        <div className="flex items-end gap-6 mb-5">
          <div>
            <div className="text-6xl font-extrabold tracking-tight tabular-nums leading-none">
              {score}
            </div>
            <div className="text-xs text-muted-foreground mt-1.5 uppercase tracking-[0.16em]">
              your score
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            {correct}/{passage.questions.length} correct ·{" "}
            {(elapsedMs / 1000).toFixed(1)}s
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-background p-4 mb-5">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-3">
            Today · HSK {level} · Reading
          </div>
          <ol className="space-y-2">
            {combined.slice(0, 5).map((s, idx) => {
              const isYou = s.name === "you";
              const rank = idx + 1;
              return (
                <li
                  key={`${s.name}-${idx}`}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                    isYou ? "bg-sky-soft/60" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid place-items-center w-7 h-7 rounded-xl text-[12px] font-bold ${
                        rank === 1
                          ? "bg-cinnabar text-white"
                          : rank === 2
                            ? "bg-jade text-white"
                            : rank === 3
                              ? "bg-sky text-white"
                              : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {rank}
                    </span>
                    <span className="text-sm font-semibold">
                      {isYou ? "你" : s.name}
                    </span>
                  </div>
                  <span className="text-sm font-bold tabular-nums">
                    {s.score}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {myRank <= 3 ? (
          <div className="rounded-2xl border-2 border-sky bg-sky-soft/50 p-4 flex items-center gap-3">
            <span className="text-3xl">{myRank === 1 ? "金" : myRank === 2 ? "银" : "铜"}</span>
            <div>
              <div className="font-extrabold text-base">
                {myRank === 1 ? "今日金牌" : myRank === 2 ? "今日银牌" : "今日铜牌"}
              </div>
              <div className="text-xs text-muted-foreground">
                HSK {level} · 阅读挑战 · saved to your medal cabinet
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">
            前 3 名才有奖章。今天的榜首 {combined[0].score} 分。
          </div>
        )}
      </div>
    );
  }

  if (reading) {
    return (
      <div className="fade-in">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-4">
          Read the passage · HSK {level}
        </div>
        <div className="rounded-2xl bg-background border border-border p-5 sm:p-6 mb-5">
          <p
            className="font-hanzi text-xl sm:text-2xl leading-[1.9] text-foreground"
            style={{ fontWeight: 500 }}
          >
            {passage.hanzi}
          </p>
          {showTranslation && (
            <p className="text-sm text-muted-foreground mt-4 leading-relaxed border-t border-border pt-4">
              {passage.english}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
          >
            {showTranslation ? "Hide translation" : "Show translation"}
          </button>
          <button
            type="button"
            onClick={() => {
              startedAt.current = Date.now(); // start clock when they hit Begin questions
              setReading(false);
            }}
            className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-foreground text-background text-[14px] font-bold hover:brightness-110 active:scale-[0.97] transition-all"
          >
            Begin questions →
          </button>
        </div>
      </div>
    );
  }

  const q = passage.questions[qIdx];
  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-5">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
          Question {qIdx + 1} / {passage.questions.length}
        </div>
        <div className="flex gap-1">
          {passage.questions.map((_, idx) => (
            <span
              key={idx}
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background:
                  idx < qIdx
                    ? "var(--jade)"
                    : idx === qIdx
                      ? "var(--sky)"
                      : "var(--border)",
              }}
            />
          ))}
        </div>
      </div>
      <h3 className="text-xl font-extrabold tracking-tight mb-5">{q.q}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {q.choices.map((c, idx) => {
          const isCorrect = idx === q.answer;
          const isPicked = idx === picked;
          let stateCls = "border-border bg-background hover:border-foreground/30";
          if (picked !== null) {
            if (isCorrect) stateCls = "border-jade bg-jade-soft/60";
            else if (isPicked) stateCls = "border-cinnabar bg-cinnabar-soft/40";
            else stateCls = "border-border bg-background opacity-60";
          }
          return (
            <button
              key={idx}
              onClick={() => choose(idx)}
              disabled={picked !== null}
              className={`text-left rounded-xl border-2 px-4 py-3.5 text-sm font-semibold transition-all ${stateCls}`}
            >
              {c}
            </button>
          );
        })}
      </div>
    </div>
  );
}
