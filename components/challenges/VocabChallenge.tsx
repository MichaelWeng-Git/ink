"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Word } from "@/lib/curriculum";
import { decks } from "@/lib/hsk-decks";
import {
  computeScore,
  saveRun,
  saveBadge,
  fakeStandingsFor,
  todayKey,
} from "@/lib/daily-challenge";

const TOTAL_Q = 10;
const TARGET_MS = 60_000; // 60s for a full speed bonus

type Q = { word: Word; choices: string[]; answerIdx: number };

function pick<T>(arr: T[], n: number, rng: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

function dailyRng(seed: string): () => number {
  let s = 0;
  for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    s = (s * 1103515245 + 12345) >>> 0;
    return s / 0xffffffff;
  };
}

function buildQuiz(level: number): Q[] {
  const pool = decks.find((d) => d.hsk === level)?.words ?? decks[0].words;
  const rng = dailyRng(`${todayKey()}-${level}`);
  const picked = pick(pool, Math.min(TOTAL_Q, pool.length), rng);
  return picked.map((word) => {
    const distractors = pick(
      pool.filter((w) => w.english !== word.english),
      3,
      rng,
    );
    const choices = pick([word, ...distractors], 4, rng).map((w) => w.english);
    const answerIdx = choices.indexOf(word.english);
    return { word, choices, answerIdx };
  });
}

export default function VocabChallenge({
  level = 1,
  onComplete,
}: {
  level?: number;
  onComplete?: (score: number) => void;
}) {
  const questions = useMemo(() => buildQuiz(level), [level]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());
  const finishedRun = useRef(false);

  const q = questions[i];
  const elapsedMs = done ? Date.now() - startedAt.current : 0;
  const { score, accuracy } = done
    ? computeScore(correct, questions.length, elapsedMs, TARGET_MS)
    : { score: 0, accuracy: 0 };

  useEffect(() => {
    if (!done || finishedRun.current) return;
    finishedRun.current = true;
    const date = todayKey();
    saveRun({
      date,
      type: "vocab",
      level,
      score,
      accuracy,
      elapsedMs,
      completedAt: Date.now(),
    });
    // Award medal if your score lands in top 3 of today's level
    const standings = fakeStandingsFor(date, level, "vocab");
    const combined = [...standings, { name: "you", score }]
      .sort((a, b) => b.score - a.score);
    const rank = combined.findIndex((s) => s.name === "you") + 1;
    if (rank >= 1 && rank <= 3) {
      saveBadge({
        date,
        type: "vocab",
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
    const isRight = idx === q.answerIdx;
    if (isRight) setCorrect((c) => c + 1);
    setTimeout(() => {
      if (i + 1 < questions.length) {
        setI(i + 1);
        setPicked(null);
      } else {
        setDone(true);
      }
    }, 550);
  };

  if (done) {
    const date = todayKey();
    const standings = fakeStandingsFor(date, level, "vocab");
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
            {correct}/{questions.length} correct ·{" "}
            {(elapsedMs / 1000).toFixed(1)}s
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-background p-4 mb-5">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-3">
            Today · HSK {level} · Vocab
          </div>
          <ol className="space-y-2">
            {combined.slice(0, 5).map((s, idx) => {
              const isYou = s.name === "you";
              const rank = idx + 1;
              return (
                <li
                  key={`${s.name}-${idx}`}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                    isYou ? "bg-cinnabar-soft/60" : ""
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
          <div className="rounded-2xl border-2 border-cinnabar bg-cinnabar-soft/40 p-4 flex items-center gap-3">
            <span className="text-3xl">{myRank === 1 ? "金" : myRank === 2 ? "银" : "铜"}</span>
            <div>
              <div className="font-extrabold text-base">
                {myRank === 1 ? "今日金牌" : myRank === 2 ? "今日银牌" : "今日铜牌"}
              </div>
              <div className="text-xs text-muted-foreground">
                HSK {level} · 词汇挑战 · saved to your medal cabinet
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">
            前 3 名才有奖章。今天的榜首 {combined[0].score} 分。明天换一种题型，可能你能拿。
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-5">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
          {i + 1} / {questions.length} · HSK {level}
        </div>
        <div className="flex gap-1">
          {questions.map((_, idx) => (
            <span
              key={idx}
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background:
                  idx < i
                    ? "var(--jade)"
                    : idx === i
                      ? "var(--cinnabar)"
                      : "var(--border)",
              }}
            />
          ))}
        </div>
      </div>

      <div className="mb-2">
        <div
          className="font-hanzi text-[72px] sm:text-[88px] leading-[0.95] tracking-tight mb-1"
          style={{ fontWeight: 600 }}
        >
          {q.word.hanzi}
        </div>
        <div className="text-base text-muted-foreground tracking-wide">
          {q.word.pinyin}
        </div>
      </div>

      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mt-6 mb-3">
        Which one matches?
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {q.choices.map((c, idx) => {
          const isCorrect = idx === q.answerIdx;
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
