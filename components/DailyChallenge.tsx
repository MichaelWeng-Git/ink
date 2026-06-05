"use client";

import { useEffect, useState } from "react";
import VocabChallenge from "@/components/challenges/VocabChallenge";
import ReadingChallenge from "@/components/challenges/ReadingChallenge";
import WritingChallenge from "@/components/challenges/WritingChallenge";
import { knownCount } from "@/lib/progress";
import { challengeLevelFromKnown } from "@/lib/road";
import {
  todayType,
  todayKey,
  label,
  dayName,
  getMyBestToday,
  getMyBadges,
  fakeStandingsFor,
  type ChallengeType,
  type Badge,
} from "@/lib/daily-challenge";

function tintFor(type: ChallengeType) {
  switch (type) {
    case "vocab":   return { accent: "text-cinnabar-deep", bg: "bg-cinnabar-soft/50", chip: "bg-cinnabar-soft text-cinnabar-deep" };
    case "reading": return { accent: "text-sky-deep",      bg: "bg-sky-soft/50",      chip: "bg-sky-soft text-sky-deep" };
    case "writing": return { accent: "text-plum",          bg: "bg-plum-soft/50",     chip: "bg-plum-soft text-plum" };
    case "mixed":   return { accent: "text-jade-deep",     bg: "bg-jade-soft/50",     chip: "bg-jade-soft text-jade-deep" };
  }
}

export default function DailyChallenge() {
  const [mounted, setMounted] = useState(false);
  const [level, setLevel] = useState<1 | 2 | 3 | 4>(1);
  const [playing, setPlaying] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [badges, setBadges] = useState<Badge[]>([]);

  const type = todayType();
  const labels = label(type);
  const tint = tintFor(type);

  useEffect(() => {
    setMounted(true);
    setLevel(challengeLevelFromKnown(knownCount()));
    setBadges(getMyBadges());
    const onProgress = () => {
      setLevel(challengeLevelFromKnown(knownCount()));
    };
    window.addEventListener("ink:progress", onProgress);
    window.addEventListener("storage", onProgress);
    return () => {
      window.removeEventListener("ink:progress", onProgress);
      window.removeEventListener("storage", onProgress);
    };
  }, []);

  useEffect(() => {
    if (mounted) setBadges(getMyBadges());
  }, [refreshKey, mounted]);

  if (!mounted) {
    // Avoid SSR/hydration mismatch — render skeleton until client mounts
    return <div className="rounded-3xl border border-border bg-surface h-40 mb-8" />;
  }

  const myBest = getMyBestToday(type);
  const standings = fakeStandingsFor(todayKey(), level, type);
  const topScore = standings[0].score;
  const supported = type === "vocab" || type === "reading" || type === "writing";

  return (
    <section
      className={`rounded-3xl ${tint.bg} border border-border overflow-hidden mb-8`}
    >
      {!playing ? (
        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className={`text-[11px] uppercase tracking-[0.22em] font-bold px-2.5 py-1 rounded-full ${tint.chip}`}>
                {dayName()} · 今日挑战
              </span>
            </div>
            <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-muted-foreground px-2.5 py-1 rounded-full bg-surface border border-border">
              HSK {level}
            </span>
          </div>

          <h2 className="text-2xl sm:text-[32px] font-extrabold tracking-tight mb-2 leading-tight">
            {labels.zh}
            <span className={`ml-2 ${tint.accent}`}>· {labels.en}</span>
          </h2>

          {supported ? (
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-5 max-w-xl">
              {type === "vocab"
                ? "10 个词。看汉字，挑英文。又快又准的人拿今日金牌。"
                : type === "reading"
                  ? "一篇短文 + 3 个问题。读完再开始计时，所以慢慢看没关系。"
                  : "今日一字。拿笔在纸上写，拍张照——评分看辨识 / 平衡 / 笔划。"}
            </p>
          ) : (
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-5 max-w-xl">
              综合挑战正在做。明天会有词汇挑战。
            </p>
          )}

          {/* Status row */}
          <div className="grid sm:grid-cols-3 gap-3 mb-6">
            <Stat label="Today's leader" value={`${topScore}`} sub={standings[0].name} />
            <Stat
              label="Your best today"
              value={myBest ? String(myBest.score) : "—"}
              sub={myBest ? `${(myBest.elapsedMs / 1000).toFixed(0)}s` : "not yet"}
            />
            <Stat
              label="Medals"
              value={String(badges.length)}
              sub="in cabinet"
            />
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            {supported ? (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-foreground text-background text-[15px] font-bold hover:brightness-110 active:scale-[0.97] transition-all"
              >
                {myBest ? "Try again →" : "Begin →"}
              </button>
            ) : (
              <div className="text-sm text-muted-foreground">敬请期待</div>
            )}
            <a
              href="/challenge"
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 font-semibold"
            >
              排行榜 + 奖牌橱 + 历史 →
            </a>
          </div>
        </div>
      ) : (
        <div className="p-6 sm:p-8">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setRefreshKey((k) => k + 1);
            }}
            className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 mb-5 inline-block"
          >
            ← back to today
          </button>
          {type === "vocab" && (
            <VocabChallenge
              level={level}
              onComplete={() => setRefreshKey((k) => k + 1)}
            />
          )}
          {type === "reading" && (
            <ReadingChallenge
              level={level}
              onComplete={() => setRefreshKey((k) => k + 1)}
            />
          )}
          {type === "writing" && (
            <WritingChallenge
              level={level}
              onComplete={() => setRefreshKey((k) => k + 1)}
            />
          )}
        </div>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl bg-surface border border-border px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">
        {label}
      </div>
      <div className="flex items-baseline gap-2">
        <div className="text-2xl font-extrabold tabular-nums leading-none">
          {value}
        </div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}

