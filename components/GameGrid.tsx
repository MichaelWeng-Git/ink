"use client";

import { useEffect, useState } from "react";
import GameCard from "@/components/GameCard";
import {
  DailyChallengeCover,
  IdiomFillCover,
  MultiplayerCover,
  RankedDuelCover,
  ToneSleuthCover,
  WordDragonCover,
} from "@/components/GameCovers";
import { readDuel, tierLabel, type DuelState } from "@/lib/duel-tier";
import { todayType, type ChallengeType } from "@/lib/daily-challenge";

const CHALLENGE_LABELS: Record<ChallengeType, string> = {
  vocab: "词义",
  reading: "句子填空",
  writing: "拼音",
  mixed: "综合",
};

/** Format "5h 23m" countdown to next midnight */
function timeToMidnight(): string {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const ms = next.getTime() - now.getTime();
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export default function GameGrid() {
  const [mounted, setMounted] = useState(false);
  const [duel, setDuel] = useState<DuelState | null>(null);
  const [challengeType, setChallengeType] = useState<ChallengeType>("vocab");
  const [resetIn, setResetIn] = useState("");

  useEffect(() => {
    setMounted(true);
    setDuel(readDuel());
    setChallengeType(todayType());
    setResetIn(timeToMidnight());

    const refresh = () => setDuel(readDuel());
    window.addEventListener("ink:duel", refresh);
    window.addEventListener("storage", refresh);

    // tick the countdown every 30s
    const tick = setInterval(() => setResetIn(timeToMidnight()), 30_000);
    return () => {
      window.removeEventListener("ink:duel", refresh);
      window.removeEventListener("storage", refresh);
      clearInterval(tick);
    };
  }, []);

  // Derived stats — gracefully degrade to defaults until mounted
  const played = duel ? duel.wins + duel.losses : 0;
  const winRate = played > 0 ? Math.round((duel!.wins / played) * 100) : null;
  const bestLabel = duel ? tierLabel(duel.bestRank) : null;
  const hasPlayedDuel = played > 0;
  const todayChallengeLabel = CHALLENGE_LABELS[challengeType];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      {/* 1. RANKED DUEL */}
      <GameCard
        href="/duel"
        title="Ranked Duel"
        subtitle="段位赛 · climb 青铜 → 墨"
        background="radial-gradient(120% 90% at 30% 20%, color-mix(in oklab, white 18%, var(--cinnabar)) 0%, var(--cinnabar) 55%, var(--cinnabar-deep) 100%)"
        cover={<RankedDuelCover />}
        badge={
          hasPlayedDuel
            ? { label: "Hot", tone: "hot" }
            : { label: "Start", tone: "new" }
        }
        stats={
          hasPlayedDuel && bestLabel
            ? [
                { icon: "trophy", label: `Best ${bestLabel}` },
                { icon: "play", label: `${duel!.wins}W ${duel!.losses}L` },
                { icon: "clock", label: `${winRate}%` },
              ]
            : [
                { icon: "trophy", label: "7 rounds" },
                { icon: "play", label: "3 lives" },
                { icon: "clock", label: "~5 min" },
              ]
        }
      />

      {/* Daily Challenge used to be a card here but it lost presence
          buried in a 6-card grid — it's now a hero strip on /today
          where it can actually drive daily activity. */}

      {/* Multiplayer used to be a card here but it 404'd (no /room route).
          It now lives as the JoinGameBar at the top of /game where it can
          actually accept a code or host. Keeping the import in case we add
          a "live rooms list" later. */}

      {/* 3. WORD DRAGON */}
      <GameCard
        href="/game/word-dragon"
        title="Word Dragon"
        subtitle="词语接龙 · chain words, snake-style"
        background="radial-gradient(120% 90% at 70% 20%, color-mix(in oklab, white 18%, var(--plum)) 0%, var(--plum) 55%, var(--plum-deep) 100%)"
        cover={<WordDragonCover />}
        badge={{ label: "New", tone: "new" }}
        stats={[
          { icon: "question", label: "Endless" },
          { icon: "clock", label: "20s/turn" },
          { icon: "play", label: "Solo" },
        ]}
      />

      {/* 5. TONE SLEUTH */}
      <GameCard
        href="/game/tone-sleuth"
        title="Tone Sleuth"
        subtitle="声调侦探 · spot the lying pinyin"
        background="radial-gradient(120% 90% at 30% 25%, color-mix(in oklab, white 18%, var(--sky)) 0%, var(--sky) 55%, var(--sky-deep) 100%)"
        cover={<ToneSleuthCover />}
        stats={[
          { icon: "question", label: "10 cards" },
          { icon: "clock", label: "~1 min" },
          { icon: "play", label: "Solo" },
        ]}
      />

      {/* 6. IDIOM FILL */}
      <GameCard
        href="/game/idiom-fill"
        title="Idiom Fill"
        subtitle="成语填空 · one character is missing"
        background="radial-gradient(120% 90% at 70% 75%, color-mix(in oklab, white 18%, var(--rose)) 0%, var(--rose) 55%, var(--rose-deep) 100%)"
        cover={<IdiomFillCover />}
        stats={[
          { icon: "question", label: "12 cards" },
          { icon: "clock", label: "~2 min" },
          { icon: "play", label: "Solo" },
        ]}
      />
    </div>
  );
}
