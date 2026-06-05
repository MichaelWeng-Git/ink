"use client";

import { useState } from "react";
import { computeAchievements, type Achievement } from "@/lib/achievements";
import { read, useProgress } from "@/lib/progress";
import { readPlacement } from "@/lib/placement";
import { pickKaomoji } from "@/lib/kaomoji";

const TINT_COLORS: Record<
  Achievement["tint"],
  { solid: string; soft: string; ink: string }
> = {
  cinnabar: { solid: "var(--cinnabar)", soft: "var(--cinnabar-soft)", ink: "var(--cinnabar-deep)" },
  jade:     { solid: "var(--jade)",     soft: "var(--jade-soft)",     ink: "var(--jade-deep)" },
  sky:      { solid: "var(--sky)",      soft: "var(--sky-soft)",      ink: "var(--sky-deep)" },
  plum:     { solid: "var(--plum)",     soft: "var(--plum-soft)",     ink: "var(--plum-deep)" },
  apricot:  { solid: "var(--apricot)",  soft: "var(--apricot-soft)",  ink: "var(--apricot-deep)" },
  rose:     { solid: "var(--rose)",     soft: "var(--rose-soft)",     ink: "var(--rose-deep)" },
  ocean:    { solid: "var(--ocean)",    soft: "var(--ocean-soft)",    ink: "var(--ocean-deep)" },
  forest:   { solid: "var(--forest)",   soft: "var(--forest-soft)",   ink: "var(--forest-deep)" },
  bronze:   { solid: "var(--bronze)",   soft: "var(--bronze-soft)",   ink: "var(--bronze-deep)" },
};

export default function AchievementStrip() {
  const [active, setActive] = useState<Achievement | null>(null);

  const achievements = useProgress(() => {
    const p = read();
    const unlocked =
      typeof window !== "undefined" ? readPlacement().unlocked : 1;
    return computeAchievements(p, unlocked);
  });

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="card-float rounded-3xl bg-surface px-5 py-5">
      <div className="flex items-end justify-between mb-4 flex-wrap gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1">
            Achievements
          </div>
          <div className="text-2xl font-extrabold tabular-nums leading-none">
            {unlockedCount}
            <span className="text-base text-muted-foreground tabular-nums ml-1.5 font-bold">
              / {achievements.length}
            </span>
          </div>
        </div>
        {active && (
          <div className="text-xs text-foreground/75 italic max-w-[260px] text-right leading-snug">
            <span className="font-mono not-italic mr-1.5 text-foreground/60">
              {pickKaomoji(active.unlocked ? "proud" : "curious", active.id)}
            </span>
            {active.unlocked ? `Unlocked · ${active.label}` : active.hint}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2.5">
        {achievements.map((a) => (
          <Medal
            key={a.id}
            achievement={a}
            onHover={() => setActive(a)}
            onLeave={() => setActive(null)}
          />
        ))}
      </div>
    </div>
  );
}

function Medal({
  achievement,
  onHover,
  onLeave,
}: {
  achievement: Achievement;
  onHover: () => void;
  onLeave: () => void;
}) {
  const t = TINT_COLORS[achievement.tint];
  const unlocked = achievement.unlocked;
  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onFocus={onHover}
      onBlur={onLeave}
      title={`${achievement.label} — ${achievement.unlocked ? "unlocked" : achievement.hint}`}
      className="group relative flex flex-col items-center justify-center rounded-2xl transition-colors active:scale-95"
      style={{
        width: 60,
        height: 60,
        background: unlocked ? t.solid : "var(--muted)",
        color: unlocked ? "white" : "var(--muted-foreground)",
        boxShadow: unlocked
          ? `0 1px 2px rgba(20,20,30,0.06), 0 6px 18px -6px ${t.solid}, inset 0 1px 0 rgba(255,255,255,0.25)`
          : "inset 0 0 0 1px var(--border)",
        opacity: unlocked ? 1 : 0.7,
      }}
    >
      <span
        aria-hidden
        className="font-hanzi leading-none"
        style={{
          fontSize: achievement.hanzi.length > 1 ? 16 : 24,
          fontWeight: 700,
          filter: unlocked ? undefined : "blur(0.5px)",
        }}
      >
        {achievement.hanzi}
      </span>
      <span
        className="text-[8px] uppercase tracking-[0.18em] font-bold mt-1 px-1 leading-none truncate w-full"
        style={{
          opacity: unlocked ? 0.85 : 0.6,
        }}
      >
        {achievement.label}
      </span>
    </button>
  );
}
