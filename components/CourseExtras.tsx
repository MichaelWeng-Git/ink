"use client";

import Link from "next/link";
import { useMemo } from "react";
import { stories } from "@/lib/stories";
import { scenarios } from "@/lib/scenarios";
import { pickGiftForHskDay, giftKindLabel } from "@/lib/daily-gift";

function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const TINT_BY_HSK: Record<number, { ink: string; soft: string; solid: string; shadow: string }> = {
  1: { ink: "var(--cinnabar-deep)", soft: "var(--cinnabar-soft)", solid: "var(--cinnabar)", shadow: "var(--cinnabar-deep)" },
  2: { ink: "var(--jade-deep)",     soft: "var(--jade-soft)",     solid: "var(--jade)",     shadow: "var(--jade-deep)" },
  3: { ink: "var(--sky-deep)",      soft: "var(--sky-soft)",      solid: "var(--sky)",      shadow: "var(--sky-deep)" },
  4: { ink: "var(--plum-deep)",     soft: "var(--plum-soft)",     solid: "var(--plum)",     shadow: "var(--plum-deep)" },
  5: { ink: "var(--apricot-deep)",  soft: "var(--apricot-soft)",  solid: "var(--apricot)",  shadow: "var(--apricot-deep)" },
  6: { ink: "var(--rose-deep)",     soft: "var(--rose-soft)",     solid: "var(--rose)",     shadow: "var(--rose-deep)" },
  7: { ink: "var(--ocean-deep)",    soft: "var(--ocean-soft)",    solid: "var(--ocean)",    shadow: "var(--ocean-deep)" },
  8: { ink: "var(--forest-deep)",   soft: "var(--forest-soft)",   solid: "var(--forest)",   shadow: "var(--forest-deep)" },
  9: { ink: "var(--bronze-deep)",   soft: "var(--bronze-soft)",   solid: "var(--bronze)",   shadow: "var(--bronze-deep)" },
};

/**
 * Beyond the vocabulary — cultural extras curated per HSK level.
 *
 *   - Stories at or below the level
 *   - Scenarios at or below the level
 *   - 今日智慧 · A curated idiom/poem rotated daily for the level
 *
 * Shown below the lesson nodes on each HSK course page.
 */
export default function CourseExtras({ level }: { level: number }) {
  const tint = TINT_BY_HSK[level] ?? TINT_BY_HSK[1];
  const day = localDay();

  const storiesAt = useMemo(
    () => stories.filter((s) => s.hsk <= level).slice(0, 6),
    [level],
  );
  const scenariosAt = useMemo(
    () => scenarios.filter((s) => s.hsk <= level).slice(0, 6),
    [level],
  );
  const wisdom = useMemo(() => pickGiftForHskDay(level, day), [level, day]);

  return (
    <section className="mt-12 sm:mt-16">
      <div
        className="text-[10px] uppercase tracking-[0.32em] font-bold mb-4 px-1"
        style={{ color: tint.ink }}
      >
        Beyond the words
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed max-w-xl mb-6 px-1">
        Words are only the bones. Below: real stories at this level, dialogues
        you might actually have, and one piece of classical wisdom that fits
        what you can read.
      </p>

      {/* Today's wisdom — the daily rotating idiom/poem */}
      {wisdom && (
        <div
          className="card-float rounded-2xl px-5 py-4 mb-8"
          style={{ background: tint.soft }}
        >
          <div className="flex items-center justify-between mb-2">
            <div
              className="text-[10px] uppercase tracking-[0.22em] font-bold"
              style={{ color: tint.ink }}
            >
              {giftKindLabel(wisdom.kind).zh} · {giftKindLabel(wisdom.kind).en}
            </div>
            <div className="text-[9px] uppercase tracking-[0.22em] text-muted-foreground font-semibold">
              今日智慧
            </div>
          </div>
          <p
            className="font-hanzi text-lg sm:text-xl leading-[30px] text-foreground/95"
            style={{ fontWeight: 500 }}
          >
            {wisdom.hanzi}
          </p>
          <p className="text-[11px] text-muted-foreground tabular-nums mt-1.5">
            {wisdom.pinyin}
          </p>
          <p className="text-sm text-foreground/75 italic mt-1 leading-snug">
            {wisdom.english}
          </p>
          {wisdom.note && (
            <p className="text-[11px] text-muted-foreground mt-2 leading-snug">
              {wisdom.note}
            </p>
          )}
        </div>
      )}

      {/* Stories */}
      {storiesAt.length > 0 && (
        <div className="mb-8">
          <div
            className="text-[11px] uppercase tracking-[0.22em] font-bold mb-3 px-1"
            style={{ color: tint.ink }}
          >
            Stories
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {storiesAt.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/stories/${s.id}`}
                  className="card-float group block rounded-2xl bg-surface px-4 py-3.5 transition-shadow"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="grid place-items-center w-10 h-10 rounded-xl font-hanzi text-base shrink-0 text-white"
                      style={{
                        background: tint.solid,
                        boxShadow: `0 5px 9px -3px ${tint.shadow}`,
                        fontWeight: 700,
                      }}
                    >
                      故
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className="font-hanzi text-base mb-0.5"
                        style={{ fontWeight: 600 }}
                      >
                        {s.chineseTitle}
                      </div>
                      <div className="text-xs text-muted-foreground leading-snug">
                        {s.title}
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Scenarios */}
      {scenariosAt.length > 0 && (
        <div className="mb-2">
          <div
            className="text-[11px] uppercase tracking-[0.22em] font-bold mb-3 px-1"
            style={{ color: tint.ink }}
          >
            Scenarios
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {scenariosAt.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/scenarios/${s.id}`}
                  className="card-float group block rounded-2xl bg-surface px-4 py-3.5 transition-shadow"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="grid place-items-center w-10 h-10 rounded-xl font-hanzi text-base shrink-0 text-white"
                      style={{
                        background: tint.solid,
                        boxShadow: `0 5px 9px -3px ${tint.shadow}`,
                        fontWeight: 700,
                      }}
                    >
                      场
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className="font-hanzi text-base mb-0.5"
                        style={{ fontWeight: 600 }}
                      >
                        {s.chineseTitle}
                      </div>
                      <div className="text-xs text-muted-foreground leading-snug">
                        {s.title}
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
