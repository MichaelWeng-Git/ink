"use client";

import { useMemo, useState } from "react";
import { allWords } from "@/lib/all-words";
import { read, useProgress } from "@/lib/progress";
import { readPlacement } from "@/lib/placement";
import type { Word, HSKLevel } from "@/lib/curriculum";
import AchievementStrip from "@/components/AchievementStrip";
import EmptyHanzi from "@/components/EmptyHanzi";

type Strength = "locked" | "fresh" | "learning" | "known" | "mastered";

const HSK_TIERS: Record<
  HSKLevel,
  { name: string; tag: string; solid: string; soft: string; ink: string; shadow: string }
> = {
  1: { name: "Beginner",   tag: "一级", solid: "var(--cinnabar)", soft: "var(--cinnabar-soft)", ink: "var(--cinnabar-deep)", shadow: "var(--cinnabar-deep)" },
  2: { name: "Elementary", tag: "二级", solid: "var(--jade)",     soft: "var(--jade-soft)",     ink: "var(--jade-deep)",     shadow: "var(--jade-deep)" },
  3: { name: "Lower-int",  tag: "三级", solid: "var(--sky)",      soft: "var(--sky-soft)",      ink: "var(--sky-deep)",      shadow: "var(--sky-deep)" },
  4: { name: "Intermediate", tag: "四级", solid: "var(--plum)",   soft: "var(--plum-soft)",     ink: "var(--plum-deep)",     shadow: "var(--plum-deep)" },
  5: { name: "Upper-int",  tag: "五级", solid: "var(--apricot)",  soft: "var(--apricot-soft)",  ink: "var(--apricot-deep)",  shadow: "var(--apricot-deep)" },
  6: { name: "Advanced",   tag: "六级", solid: "var(--rose)",     soft: "var(--rose-soft)",     ink: "var(--rose-deep)",     shadow: "var(--rose-deep)" },
  7: { name: "Master I",   tag: "七级", solid: "var(--ocean)",    soft: "var(--ocean-soft)",    ink: "var(--ocean-deep)",    shadow: "var(--ocean-deep)" },
  8: { name: "Master II",  tag: "八级", solid: "var(--forest)",   soft: "var(--forest-soft)",   ink: "var(--forest-deep)",   shadow: "var(--forest-deep)" },
  9: { name: "Sage",       tag: "九级", solid: "var(--bronze)",   soft: "var(--bronze-soft)",   ink: "var(--bronze-deep)",   shadow: "var(--bronze-deep)" },
};

function strengthOf(state: { rating: string; reps: number } | undefined): Strength {
  if (!state) return "fresh"; // word exists in curriculum but never touched
  if (state.rating !== "good") return "learning";
  if (state.reps >= 3) return "mastered";
  if (state.reps >= 1) return "known";
  return "learning";
}

type Card = {
  word: Word;
  hsk: HSKLevel;
  strength: Strength;
};

/**
 * Hanzi-dex — your collection of Chinese characters, organized like a
 * Pokédex. Every word in the curriculum at your unlocked HSK level (plus
 * one beyond) shows up; the ones you haven't seen yet are silhouettes you
 * can still see — and want to fill in.
 *
 * Top: per-HSK-level progress strip ("HSK 1 — 12 / 150").
 * Body: card grid, grouped by HSK level, with rarity tier coloring.
 */
export default function HanziDex() {
  const [hsk, setHsk] = useState<HSKLevel | "all">("all");
  const unlocked = useState<HSKLevel>(() => {
    if (typeof window === "undefined") return 1 as HSKLevel;
    return readPlacement().unlocked;
  })[0];

  const items = useProgress(() => {
    const p = read();
    const list: Card[] = [];
    for (const w of allWords().values()) {
      const level = (w.hsk ?? 1) as HSKLevel;
      // Hide tiers far above the user's current level (avoids overwhelming
      // a beginner with thousands of HSK 9 words). +1 above their unlock.
      if (level > Math.min(9, unlocked + 1)) continue;
      const state = p.words[w.hanzi];
      const seenStrength = strengthOf(state);
      // Words above their unlocked level appear as "locked" silhouettes.
      const strength: Strength = level > unlocked ? "locked" : seenStrength;
      list.push({ word: w, hsk: level, strength });
    }
    return list;
  });

  // Per-HSK summary numbers
  const summary = useMemo(() => {
    const buckets: Record<number, { total: number; collected: number; mastered: number }> = {};
    for (const it of items) {
      const b = (buckets[it.hsk] ??= { total: 0, collected: 0, mastered: 0 });
      b.total += 1;
      if (it.strength === "known" || it.strength === "mastered") b.collected += 1;
      if (it.strength === "mastered") b.mastered += 1;
    }
    return buckets;
  }, [items]);

  const visible = useMemo(() => {
    const filtered = hsk === "all" ? items : items.filter((it) => it.hsk === hsk);
    // Order: mastered → known → learning → fresh → locked
    const order: Strength[] = ["mastered", "known", "learning", "fresh", "locked"];
    return [...filtered].sort(
      (a, b) =>
        a.hsk - b.hsk ||
        order.indexOf(a.strength) - order.indexOf(b.strength),
    );
  }, [items, hsk]);

  const totalCollected = items.filter(
    (it) => it.strength === "known" || it.strength === "mastered",
  ).length;
  const totalTotal = items.length;

  return (
    <div>
      {/* Achievements above the Dex header — small medal grid */}
      <div className="mb-4">
        <AchievementStrip />
      </div>

      {/* Header strip — total collected + per-tier progress pills */}
      <section className="card-float rounded-3xl bg-surface px-5 py-5 mb-6">
        <div className="flex items-end justify-between mb-4 flex-wrap gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1">
              Your Hanzi-dex
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl sm:text-5xl font-extrabold tabular-nums leading-none">
                {totalCollected}
              </span>
              <span className="text-base text-muted-foreground tabular-nums">
                / {totalTotal} collected
              </span>
            </div>
          </div>
          <div className="text-xs text-muted-foreground italic max-w-[280px] text-right">
            Each character is a card. The ones you&apos;ve mastered glow.
            Locked ones are silhouettes — for now.
          </div>
        </div>

        {/* HSK level pills with progress */}
        <div className="flex flex-wrap gap-2">
          <FilterPill
            active={hsk === "all"}
            label="ALL"
            sub={`${totalCollected} / ${totalTotal}`}
            tint={null}
            onClick={() => setHsk("all")}
          />
          {Object.entries(summary).map(([levelStr, b]) => {
            const level = Number(levelStr) as HSKLevel;
            const tier = HSK_TIERS[level];
            return (
              <FilterPill
                key={level}
                active={hsk === level}
                label={`HSK ${level}`}
                sub={`${b.collected} / ${b.total}`}
                tint={tier}
                onClick={() => setHsk(level)}
              />
            );
          })}
        </div>
      </section>

      {/* Card grid */}
      <div className="grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 gap-2.5">
        {visible.map((it) => (
          <HanziCard key={`${it.hsk}-${it.word.hanzi}`} item={it} />
        ))}
      </div>

      {visible.length === 0 && (
        <div className="relative rounded-2xl bg-muted/30 py-16 overflow-hidden">
          <EmptyHanzi char="无" size={200} />
          <div className="relative z-10 text-center px-6">
            <div className="text-base font-extrabold tracking-tight mb-1">
              Nothing matches.
            </div>
            <div className="text-xs text-muted-foreground">
              Try a different level or status filter.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterPill({
  active,
  label,
  sub,
  tint,
  onClick,
}: {
  active: boolean;
  label: string;
  sub: string;
  tint: (typeof HSK_TIERS)[HSKLevel] | null;
  onClick: () => void;
}) {
  const bg = active
    ? tint
      ? tint.solid
      : "var(--foreground)"
    : tint
      ? tint.soft
      : "color-mix(in oklab, var(--foreground) 6%, transparent)";
  const fg = active
    ? "white"
    : tint
      ? tint.ink
      : "var(--foreground)";
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12px] font-extrabold tracking-tight transition-transform active:scale-95"
      style={{ background: bg, color: fg }}
    >
      <span>{label}</span>
      <span
        className="text-[10px] font-bold tabular-nums opacity-80"
        style={{ color: fg }}
      >
        {sub}
      </span>
    </button>
  );
}

function HanziCard({ item }: { item: Card }) {
  const tier = HSK_TIERS[item.hsk];
  const { word, strength } = item;
  const isLocked = strength === "locked";
  const isMastered = strength === "mastered";
  const isKnown = strength === "known";
  const isLearning = strength === "learning";

  // Visual: each tier has its own bg. Mastered = solid color + white text +
  // gold shadow ring. Known = soft fill with deep ink. Learning = subtle
  // tint. Fresh = nearly empty card. Locked = grey silhouette.
  const background = isMastered
    ? tier.solid
    : isKnown
      ? tier.soft
      : isLearning
        ? `color-mix(in oklab, ${tier.soft} 60%, transparent)`
        : isLocked
          ? "var(--muted)"
          : "var(--surface)";

  const textColor = isMastered
    ? "white"
    : isKnown
      ? tier.ink
      : isLocked
        ? "color-mix(in oklab, var(--muted-foreground) 60%, transparent)"
        : "var(--foreground)";

  const ringStyle = isMastered
    ? {
        boxShadow:
          `0 1px 2px rgba(20, 20, 30, 0.06), 0 8px 22px -10px ${tier.solid}, inset 0 1px 0 rgba(255,255,255,0.25)`,
      }
    : isKnown
      ? {
          boxShadow:
            `0 1px 2px rgba(20, 20, 30, 0.04), 0 6px 18px -8px ${tier.solid}`,
        }
      : {};

  return (
    <div
      className="relative aspect-[3/4] rounded-xl px-1.5 py-2 flex flex-col items-center justify-center text-center transition-shadow"
      style={{
        background,
        color: textColor,
        ...ringStyle,
      }}
      title={
        isLocked
          ? `Locked · HSK ${item.hsk}`
          : `${word.hanzi} · ${word.pinyin} · ${word.english}`
      }
    >
      {/* HSK tier ribbon (top-left) */}
      <span
        className="absolute top-1 left-1.5 text-[8px] uppercase tracking-[0.18em] font-bold leading-none"
        style={{
          color: isMastered ? "rgba(255,255,255,0.7)" : tier.ink,
          opacity: isLocked ? 0.4 : 1,
        }}
      >
        H{item.hsk}
      </span>

      {/* Mastery indicator (top-right) */}
      {isMastered && (
        <span
          aria-hidden
          className="absolute top-1 right-1.5 text-[10px] leading-none"
          style={{ color: "rgba(255,255,255,0.9)" }}
        >
          ★
        </span>
      )}

      {/* Hanzi (silhouette when locked) */}
      <div
        className="font-hanzi leading-none mb-1 mt-1"
        style={{
          fontSize: word.hanzi.length > 2 ? 18 : 28,
          fontWeight: 600,
          filter: isLocked ? "blur(2px)" : undefined,
          opacity: isLocked ? 0.45 : 1,
        }}
      >
        {word.hanzi}
      </div>

      {/* Pinyin + meaning (hidden for locked / fresh) */}
      {!isLocked && (
        <>
          <div
            className="text-[10px] tabular-nums leading-tight"
            style={{
              color: isMastered ? "rgba(255,255,255,0.85)" : "currentColor",
              opacity: 0.85,
            }}
          >
            {word.pinyin}
          </div>
          <div
            className="text-[9px] leading-tight line-clamp-1 mt-0.5 px-0.5"
            style={{
              color: isMastered ? "rgba(255,255,255,0.65)" : "var(--muted-foreground)",
              opacity: strength === "fresh" ? 0.5 : 1,
            }}
          >
            {word.english}
          </div>
        </>
      )}
    </div>
  );
}
