"use client";

import { useEffect, useState } from "react";
import FeedCard, { FeedGroup } from "@/components/today/FeedCard";
import DailyPulseCard from "@/components/today/DailyPulseCard";
import {
  useProgress,
  dueWords,
  read,
  lessonMastery,
} from "@/lib/progress";
import { sessionMeta } from "@/lib/session";
import { nextLessonFromProgress } from "@/lib/today";
import { hskCourses } from "@/lib/hsk-courses";
import { readCurrentLevel } from "@/lib/placement";
import {
  todayType,
  type ChallengeType,
} from "@/lib/daily-challenge";
import {
  POINTS_PER_SUB,
  SUB_TIER_LABELS,
  readDuel,
  TIERS,
  TOP_TIER_IDX,
  type Rank,
} from "@/lib/duel-tier";

const CHALLENGE_LABELS: Record<ChallengeType, string> = {
  vocab: "词义",
  reading: "句子填空",
  writing: "拼音",
  mixed: "综合",
};

function timeToMidnight(): string {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const ms = next.getTime() - now.getTime();
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/**
 * The /today feed. 4-5 cards, each a thing the user can act on right now.
 * Order is intentional: today's lesson first (the primary action), then
 * review queue (if anything's due), then Mò Mò letter, then daily
 * challenge, then their current HSK path progress.
 *
 * Cards are added/skipped based on state — empty queue = no review card,
 * no audio support = no letter prompt, etc.
 */
export default function TodayFeed() {
  const [mounted, setMounted] = useState(false);
  const [level, setLevel] = useState(1);
  const [challengeType, setChallengeType] = useState<ChallengeType>("vocab");
  const [resetIn, setResetIn] = useState("");
  const [duelRank, setDuelRank] = useState<Rank>({ tierIdx: 0, subIdx: 0, points: 0 });

  useEffect(() => {
    setMounted(true);
    setLevel(readCurrentLevel());
    setChallengeType(todayType());
    setResetIn(timeToMidnight());
    setDuelRank(readDuel().rank);

    const onPlacement = () => setLevel(readCurrentLevel());
    const onDuel = () => setDuelRank(readDuel().rank);
    window.addEventListener("ink:placement", onPlacement);
    window.addEventListener("ink:duel", onDuel);
    const tick = setInterval(() => setResetIn(timeToMidnight()), 30_000);
    return () => {
      window.removeEventListener("ink:placement", onPlacement);
      window.removeEventListener("ink:duel", onDuel);
      clearInterval(tick);
    };
  }, []);

  const meta = useProgress(() => sessionMeta());
  const due = useProgress(() => dueWords().length);
  const next = useProgress(() => nextLessonFromProgress(read()));

  // Course progress (lessons complete / total) for path card
  const course = hskCourses.find((c) => c.level === level) ?? hskCourses[0];
  let lessonsDone = 0;
  if (mounted) {
    for (const u of course.units) {
      for (const { grade, lesson } of u.lessons) {
        const m = lessonMastery(lesson.words, `${grade}/${lesson.id}`);
        if (m.complete) lessonsDone++;
      }
    }
  }

  // "Almost mastered" — words with reps === 2 (one good rating away from
  // mastery at reps >= 3). Surfacing these gives users a clear "finish
  // this" target instead of an open-ended review queue.
  const almostMastered = useProgress((p) => {
    return Object.values(p.words ?? {}).filter(
      (w) => w.rating === "good" && w.reps === 2,
    ).length;
  });

  // "Recently mastered" — words that hit reps>=3 in the last 24h. Show
  // count + the most recent character.
  const recentMastered = useProgress((p) => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const entries: { hanzi: string; ts: number }[] = [];
    for (const [hanzi, w] of Object.entries(p.words ?? {})) {
      if (w.rating === "good" && w.reps >= 3 && w.ts >= cutoff) {
        entries.push({ hanzi, ts: w.ts });
      }
    }
    entries.sort((a, b) => b.ts - a.ts);
    return { count: entries.length, latest: entries[0]?.hanzi };
  });

  // Tier-up nudge — show only when within striking distance of next sub-tier
  const atTopTier = duelRank.tierIdx === TOP_TIER_IDX;
  const lpToNext = atTopTier ? 0 : POINTS_PER_SUB - duelRank.points;
  const showTierNudge = mounted && !atTopTier && lpToNext > 0 && lpToNext <= 40;
  const currentTier = TIERS[duelRank.tierIdx];
  const nextSubLabel = !atTopTier
    ? duelRank.subIdx < 2
      ? `${currentTier.zh} ${SUB_TIER_LABELS[duelRank.subIdx + 1]}`
      : `${TIERS[duelRank.tierIdx + 1]?.zh ?? "顶级"} ${SUB_TIER_LABELS[0]}`
    : "";

  const todayChallengeLabel = CHALLENGE_LABELS[challengeType];

  return (
    <FeedGroup>
      {/* Today's lesson is the big hero above the feed — we don't repeat
          it as a row here. Feed starts with secondary actions. */}

      {/* ─── 1. Review queue — only if cards are due ─── */}
      {due > 0 && (
        <FeedCard
          href="/practice/review"
          icon="忆"
          tint="cinnabar"
          kicker="Review"
          title="Spaced repetition queue"
          sub="Cards your memory's about to drop"
          badge={due}
        />
      )}

      {/* ─── 2b. "Almost mastered" nudge — finish-line motivation. Only
              shows when there's a meaningful pile (>=3) to avoid noise. ─── */}
      {almostMastered >= 3 && (
        <FeedCard
          href="/practice/review"
          icon="近"
          tint="rose"
          kicker="Almost there"
          title="One more correct to master"
          sub={`${almostMastered} word${almostMastered === 1 ? "" : "s"} sitting on the edge`}
          badge={almostMastered}
        />
      )}

      {/* ─── 2c. Recently mastered — celebrate yesterday's wins ─── */}
      {recentMastered.count > 0 && recentMastered.latest && (
        <FeedCard
          href="/profile/words"
          icon={recentMastered.latest}
          tint="jade"
          kicker="Just learned"
          title={`Mastered ${recentMastered.count} new word${recentMastered.count === 1 ? "" : "s"}`}
          sub="See them in your Hanzi-dex"
          badge={recentMastered.count}
        />
      )}

      {/* ─── Daily Pulse — one fresh sentence per day at user's HSK
            level. Sits in the feed as a card; no new layout. First-
            of-its-kind "live content" surface; if Duolingo's weakness
            is static content, this is exactly where we exploit it. ─── */}
      <DailyPulseCard level={level} />

      {/* ─── 3. Mò Mò letter — HIDDEN (Strategy 1 "cut 50%"). The
                diary surface is half-baked; entry pulled until it
                ships properly. Code preserved for revival.
      <FeedCard
        href="/momo/diary"
        icon="信"
        tint="plum"
        kicker="Mò Mò"
        title="A letter from Mò Mò"
        sub="Today's diary, written for you"
      />
      ─── */}

      {/* ─── 4. Daily challenge — countdown to reset ─── */}
      <FeedCard
        href="/challenge"
        icon="挑"
        tint="apricot"
        kicker={todayChallengeLabel}
        title="Daily challenge"
        sub={mounted ? `Resets in ${resetIn}` : "One quick round, daily"}
      />

      {/* ─── 5. Path progress — quiet, links to full tree below ─── */}
      <FeedCard
        href={`/words/hsk/${level}`}
        icon={String(level)}
        tint="jade"
        kicker="Your path"
        title={`HSK ${level}`}
        sub={mounted ? `${lessonsDone} of ${course.totalLessons} lessons done` : "Lesson by lesson"}
        badge={mounted ? `${Math.round((lessonsDone / course.totalLessons) * 100)}%` : undefined}
      />

      {/* ─── 6. Tier-up nudge — HIDDEN (Strategy 1). Points to /duel
                which is the multiplayer feature on pause until rooms
                are reliable. Card preserved for revival.
      {showTierNudge && (
        <FeedCard
          href="/duel"
          icon={currentTier.seal}
          tint="apricot"
          kicker="Almost up"
          title={`Climb to ${nextSubLabel}`}
          sub={`${lpToNext} LP away · win one duel to find out`}
          badge={`${lpToNext}`}
        />
      )}
      ─── */}
    </FeedGroup>
  );
}
