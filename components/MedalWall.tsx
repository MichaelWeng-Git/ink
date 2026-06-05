"use client";

import { useEffect, useState } from "react";
import {
  badgesGroupedByType,
  type Badge,
  type ChallengeType,
} from "@/lib/daily-challenge";

const TYPE_META: Record<
  ChallengeType,
  { zh: string; en: string; tint: string; ink: string }
> = {
  vocab:   { zh: "词汇", en: "Vocab",   tint: "var(--cinnabar-soft)", ink: "var(--cinnabar-deep)" },
  reading: { zh: "阅读", en: "Reading", tint: "var(--sky-soft)",      ink: "var(--sky-deep)" },
  writing: { zh: "写作", en: "Writing", tint: "var(--plum-soft)",     ink: "var(--plum)" },
  mixed:   { zh: "综合", en: "Mixed",   tint: "var(--jade-soft)",     ink: "var(--jade-deep)" },
};

const RANK_META: Record<
  1 | 2 | 3,
  { zh: string; en: string; outer: string; glow: string }
> = {
  1: {
    zh: "金",
    en: "Gold",
    outer: "linear-gradient(135deg, #ffe27a 0%, #d18a0e 100%)",
    glow: "0 8px 24px -10px rgba(209,138,14,0.55)",
  },
  2: {
    zh: "银",
    en: "Silver",
    outer: "linear-gradient(135deg, #ececf2 0%, #8e8c9b 100%)",
    glow: "0 8px 24px -10px rgba(142,140,155,0.55)",
  },
  3: {
    zh: "铜",
    en: "Bronze",
    outer: "linear-gradient(135deg, #e0a373 0%, #8c5630 100%)",
    glow: "0 8px 24px -10px rgba(140,86,48,0.55)",
  },
};

const TYPES: ChallengeType[] = ["vocab", "reading", "writing", "mixed"];
const RANKS: (1 | 2 | 3)[] = [1, 2, 3];

export default function MedalWall() {
  const [mounted, setMounted] = useState(false);
  const [groups, setGroups] = useState<Record<ChallengeType, Badge[]>>({
    vocab: [],
    reading: [],
    writing: [],
    mixed: [],
  });

  useEffect(() => {
    setMounted(true);
    setGroups(badgesGroupedByType());
    const onUpdate = () => setGroups(badgesGroupedByType());
    window.addEventListener("storage", onUpdate);
    return () => window.removeEventListener("storage", onUpdate);
  }, []);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-72" />;
  }

  const total = (Object.values(groups) as Badge[][]).reduce(
    (a, arr) => a + arr.length,
    0,
  );

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
      <div className="flex items-end justify-between mb-6 flex-wrap gap-2">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">
            Medal cabinet · 奖章柜
          </div>
          <h3 className="text-2xl font-extrabold tracking-tight">
            {total} medal{total === 1 ? "" : "s"}
          </h3>
        </div>
        <p className="text-xs text-muted-foreground max-w-[240px]">
          每日挑战前 3 名各得一枚。每种题型都有自己的金 / 银 / 铜。
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {TYPES.map((type) => (
          <TypeShelf key={type} type={type} badges={groups[type]} />
        ))}
      </div>
    </section>
  );
}

function TypeShelf({
  type,
  badges,
}: {
  type: ChallengeType;
  badges: Badge[];
}) {
  const meta = TYPE_META[type];
  const byRank: Record<1 | 2 | 3, Badge[]> = { 1: [], 2: [], 3: [] };
  for (const b of badges) byRank[b.rank].push(b);

  return (
    <div
      className="rounded-2xl border border-border p-4"
      style={{ background: meta.tint + "55" }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="text-[11px] uppercase tracking-[0.18em] font-bold" style={{ color: meta.ink }}>
          {meta.zh} · {meta.en}
        </div>
        <div className="text-[10px] text-muted-foreground font-semibold tabular-nums">
          {badges.length} earned
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {RANKS.map((rank) => (
          <MedalSlot
            key={rank}
            rank={rank}
            type={type}
            badges={byRank[rank]}
          />
        ))}
      </div>
    </div>
  );
}

function MedalSlot({
  rank,
  type,
  badges,
}: {
  rank: 1 | 2 | 3;
  type: ChallengeType;
  badges: Badge[];
}) {
  const r = RANK_META[rank];
  const count = badges.length;
  const earned = count > 0;
  const latest = earned
    ? badges.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0]
    : null;

  const title = earned
    ? `${TYPE_META[type].zh} ${r.zh} · ${count} 枚（最近：${latest?.date}）`
    : `${TYPE_META[type].zh} ${r.zh} · 尚未获得`;

  return (
    <div
      className="flex flex-col items-center gap-1.5 py-1"
      title={title}
    >
      <div className="relative">
        <div
          className="grid place-items-center w-14 h-14 rounded-full"
          style={{
            background: earned ? r.outer : "transparent",
            border: earned ? "none" : "2px dashed var(--border)",
            padding: earned ? 3 : 0,
            boxShadow: earned ? r.glow : "none",
            opacity: earned ? 1 : 0.55,
            filter: earned ? "none" : "grayscale(1)",
          }}
        >
          <div
            className="grid place-items-center w-full h-full rounded-full"
            style={{
              background: earned ? "var(--surface)" : "transparent",
            }}
          >
            <div
              className="font-hanzi text-xl leading-none"
              style={{
                color: earned ? "var(--foreground)" : "var(--muted-foreground)",
                fontWeight: 800,
                opacity: earned ? 1 : 0.4,
              }}
            >
              {r.zh}
            </div>
          </div>
        </div>
        {count > 1 && (
          <div
            className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full grid place-items-center text-[10px] font-extrabold tabular-nums text-background"
            style={{ background: "var(--foreground)" }}
          >
            ×{count}
          </div>
        )}
      </div>
      <div
        className="text-[10px] font-semibold tracking-tight"
        style={{
          color: earned ? "var(--foreground)" : "var(--muted-foreground)",
          opacity: earned ? 1 : 0.6,
        }}
      >
        {r.en}
      </div>
    </div>
  );
}
