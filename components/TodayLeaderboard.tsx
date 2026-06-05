"use client";

import { useEffect, useState } from "react";
import { readPlacement } from "@/lib/placement";
import { useProgress } from "@/lib/progress";
import {
  todayType,
  todayKey,
  label,
  fakeStandingsFor,
  getMyBestToday,
  getMyBadges,
  type ChallengeType,
} from "@/lib/daily-challenge";
import type { HSKCourseLevel } from "@/lib/hsk-courses";

export default function TodayLeaderboard() {
  const [mounted, setMounted] = useState(false);
  const [level, setLevel] = useState<HSKCourseLevel>(1);

  // Re-render when daily challenge runs or placement changes.
  useProgress((p) => p);

  useEffect(() => {
    setMounted(true);
    setLevel(readPlacement().unlocked);
    const refresh = () => setLevel(readPlacement().unlocked);
    window.addEventListener("ink:placement", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:placement", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-72" />;
  }

  const type: ChallengeType = todayType();
  const date = todayKey();
  const labels = label(type);
  const myBest = getMyBestToday(type, date, level);
  const standings = fakeStandingsFor(date, level, type);
  const combined = myBest
    ? [...standings, { name: "you", score: myBest.score }].sort(
        (a, b) => b.score - a.score,
      )
    : standings;

  // My medal for today (if any)
  const myBadge = getMyBadges().find(
    (b) => b.date === date && b.type === type && b.level === level,
  );
  const myMedal =
    myBadge?.rank === 1
      ? "金"
      : myBadge?.rank === 2
        ? "银"
        : myBadge?.rank === 3
          ? "铜"
          : null;

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
      <div className="flex items-end justify-between mb-5 flex-wrap gap-2">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">
            Today · {labels.en} · HSK {level}
          </div>
          <h3 className="text-2xl font-extrabold tracking-tight">Leaderboard</h3>
        </div>
        {!myBest && (
          <div className="text-xs text-muted-foreground">
            Play to add yourself to today&apos;s board.
          </div>
        )}
      </div>

      <ol className="space-y-2">
        {combined.slice(0, 10).map((s, i) => {
          const isYou = s.name === "you";
          const rank = i + 1;
          return (
            <li
              key={`${s.name}-${i}`}
              className={`flex items-center justify-between rounded-xl px-4 py-3 ${
                isYou ? "bg-cinnabar-soft/55 border border-cinnabar" : "bg-background"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={`grid place-items-center w-8 h-8 rounded-xl text-[13px] font-bold ${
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
                <span className="text-sm font-bold inline-flex items-center gap-2">
                  {isYou ? "You" : s.name}
                  {isYou && myMedal && (
                    <span className="text-base" aria-hidden>
                      {myMedal}
                    </span>
                  )}
                </span>
              </div>
              <span className="text-base font-extrabold tabular-nums">{s.score}</span>
            </li>
          );
        })}
      </ol>
      {combined.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-background/60 px-4 py-10 text-center">
          <div className="font-hanzi text-4xl text-muted-foreground mb-2">空</div>
          <div className="text-sm font-bold mb-1">今天还没人上榜</div>
          <div className="text-xs text-muted-foreground leading-snug max-w-xs mx-auto">
            跑一局每日挑战，就站上今天这块板。
          </div>
        </div>
      )}
    </section>
  );
}
