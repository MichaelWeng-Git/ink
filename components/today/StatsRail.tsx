"use client";

import { useEffect, useState } from "react";
import { useProgress, knownCount, dueWords, getActivity } from "@/lib/progress";
import { readDuel, tierLabel } from "@/lib/duel-tier";

/**
 * Desktop-only right rail on /today. Fills the dead space that used to
 * sit to the right of the lesson path on lg+ screens. We don't show this
 * on mobile/tablet — under lg the page collapses to single column.
 *
 * Strict no-duplication rule (previous side panel was deleted for being
 * a copy of ContinueBar + InkOnlyStrip):
 *   - NO "continue lesson" — ContinueBar handles that, even on desktop
 *   - NO "only on ink" links — InkOnlyStrip already has those at top
 *   - NO daily challenge — DailyChallengeStrip already shows it
 *
 * What this DOES show is read-only state nobody else surfaces on /today:
 *   - 词汇 / vocab known (lifetime good-rep words)
 *   - 复习 / due now (words to review)
 *   - 段位 / current duel rank
 *   - 这周 / 7-day activity dots (cards/day, GitHub-contribution style)
 *
 * Goal: a glance-able status card, not another CTA. The CTAs are
 * elsewhere (ContinueBar, InkOnlyStrip). This makes the desktop layout
 * feel like a real app dashboard instead of a phone screen with empty
 * room on the side.
 */
export default function StatsRail() {
  const known = useProgress(() => knownCount());
  const due = useProgress(() => dueWords().length);
  const activity = useProgress(() => getActivity());

  const [duel, setDuel] = useState<ReturnType<typeof readDuel> | null>(null);
  useEffect(() => {
    setDuel(readDuel());
    const refresh = () => setDuel(readDuel());
    window.addEventListener("ink:duel", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:duel", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // Last 7 days as YYYY-MM-DD keys, oldest → today (left → right)
  const days: { key: string; count: number; isToday: boolean }[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({
      key,
      count: activity[key] ?? 0,
      isToday: i === 0,
    });
  }

  const weekTotal = days.reduce((acc, d) => acc + d.count, 0);
  const maxDay = Math.max(1, ...days.map((d) => d.count));

  const rankZh = duel ? tierLabel(duel.rank) : "—";
  const bestZh = duel ? tierLabel(duel.bestRank) : "—";

  return (
    <aside
      className="hidden lg:flex flex-col w-[260px] xl:w-[280px] sticky top-20 self-start rounded-2xl bg-surface p-5"
      aria-label="Your stats"
      style={{
        border: "1px solid var(--border)",
        boxShadow: "0 5px 9px -3px var(--border)",
      }}
    >
      <div className="text-[10px] uppercase tracking-[0.32em] text-muted-foreground font-extrabold mb-4">
        This week
      </div>

      {/* Two big numbers stacked, dashed divider between */}
      <div className="flex items-baseline gap-3 mb-1">
        <div className="text-4xl font-extrabold tabular-nums leading-none">{known}</div>
        <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-muted-foreground">
          词汇 · known
        </div>
      </div>
      <div className="flex items-baseline gap-3 mt-3 pt-3" style={{ borderTop: "1px dashed var(--border)" }}>
        <div
          className="text-4xl font-extrabold tabular-nums leading-none"
          style={{ color: due > 0 ? "var(--cinnabar-deep)" : "var(--foreground)" }}
        >
          {due}
        </div>
        <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-muted-foreground">
          复习 · due
        </div>
      </div>

      {/* 7-day activity — slim inline bars */}
      <div className="mt-5 pt-5" style={{ borderTop: "1px dashed var(--border)" }}>
        <div className="flex items-baseline justify-between mb-2">
          <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-muted-foreground">
            7 天 · activity
          </div>
          <div className="text-[10px] font-bold tabular-nums text-muted-foreground">
            {weekTotal} cards
          </div>
        </div>
        <div className="flex items-end gap-1 h-10">
          {days.map((d) => {
            const ratio = d.count / maxDay;
            const h = d.count === 0 ? 4 : Math.max(6, Math.round(ratio * 100));
            return (
              <div
                key={d.key}
                className="flex-1 rounded-sm"
                style={{
                  height: `${h}%`,
                  background: d.count === 0
                    ? "var(--muted)"
                    : d.isToday
                      ? "var(--foreground)"
                      : "color-mix(in oklab, var(--foreground) 35%, var(--surface))",
                }}
                title={`${d.key}: ${d.count} cards`}
              />
            );
          })}
        </div>
      </div>

      {/* Duel rank — single line, no gradient card */}
      <div className="mt-5 pt-5" style={{ borderTop: "1px dashed var(--border)" }}>
        <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-muted-foreground mb-1">
          段位 · rank
        </div>
        <div className="text-lg font-extrabold tracking-tight">
          {rankZh}
        </div>
        <div className="text-[11px] text-muted-foreground mt-0.5">
          best {bestZh}
          {duel && (duel.wins + duel.losses > 0) && (
            <> · {duel.wins}W {duel.losses}L</>
          )}
        </div>
      </div>
    </aside>
  );
}

