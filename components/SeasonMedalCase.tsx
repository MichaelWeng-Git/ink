"use client";

import { useEffect, useState } from "react";
import {
  currentSeasonNumber,
  statsForSeason,
  allEarnedSeasons,
  themeForSeason,
  type SeasonStats,
  type SetBonus,
  type SeasonTheme,
} from "@/lib/seasons";

export default function SeasonMedalCase() {
  const [mounted, setMounted] = useState(false);
  const [season, setSeason] = useState<number>(0);
  const [stats, setStats] = useState<SeasonStats | null>(null);
  const [earned, setEarned] = useState<number[]>([]);

  useEffect(() => {
    setMounted(true);
    const cur = currentSeasonNumber();
    setSeason(cur);
    setStats(statsForSeason(cur));
    setEarned(allEarnedSeasons());

    const refresh = () => {
      setStats(statsForSeason(season || cur));
      setEarned(allEarnedSeasons());
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mounted || !season) return;
    setStats(statsForSeason(season));
  }, [mounted, season]);

  if (!mounted || !stats) {
    return <div className="rounded-3xl border border-border bg-surface h-72 mb-6" />;
  }

  const t = stats.theme;
  const isCurrent = season === currentSeasonNumber();

  return (
    <section className="mb-6">
      {/* Header — season chip + browse other seasons */}
      <div className="flex items-end justify-between gap-3 mb-4 flex-wrap">
        <div className="min-w-0">
          <div
            className="text-[11px] uppercase tracking-[0.22em] font-bold mb-1"
            style={{ color: `var(--${t.color}-deep, var(--${t.color}))` }}
          >
            S{season} · {t.name.zh} · {t.name.en}
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            Season medal case
          </h2>
          <p className="text-xs text-muted-foreground mt-1 italic">
            {t.blurb} · {isCurrent ? "本季限定，错过不再有" : "已过赛季"}
          </p>
        </div>
        {earned.length > 1 && (
          <select
            value={season}
            onChange={(e) => setSeason(Number(e.target.value))}
            className="h-9 rounded-full border-2 border-border bg-background px-3 text-xs font-bold focus-visible:outline-none focus-visible:border-foreground/40"
          >
            {earned.map((s) => (
              <option key={s} value={s}>
                S{s} · {themeForSeason(s).name.zh}
              </option>
            ))}
            {!earned.includes(season) && (
              <option value={season}>
                S{season} · {t.name.zh} (current)
              </option>
            )}
          </select>
        )}
      </div>

      {/* Hero — big seal + counts */}
      <div
        className="rounded-3xl border-2 p-6 sm:p-7 relative overflow-hidden"
        style={{
          borderColor: `var(--${t.color}-deep, var(--${t.color}))`,
          background: `linear-gradient(150deg, var(--${t.color}-soft) 0%, var(--surface) 70%)`,
          boxShadow: `0 8px 18px -6px var(--${t.color}-deep, var(--${t.color}))`,
        }}
      >
        <span
          aria-hidden
          className="absolute -right-12 -top-12 w-48 h-48 rounded-full opacity-25 pointer-events-none"
          style={{
            background: `radial-gradient(circle, var(--${t.color}-deep, var(--${t.color})) 0%, transparent 70%)`,
          }}
        />

        <div className="relative flex items-center gap-5 mb-5">
          <SeasonSeal theme={t} size={84} />
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1">
              {isCurrent ? "Active season · 30-day cycle" : "Past season · vaulted"}
            </div>
            <div className="grid grid-cols-3 gap-3 sm:gap-4 mt-1">
              <Tally label="金" emoji="金" value={stats.goldCount} tint={t} />
              <Tally label="银" emoji="银" value={stats.silverCount} tint={t} />
              <Tally label="铜" emoji="铜" value={stats.bronzeCount} tint={t} />
            </div>
          </div>
        </div>

        {/* Set bonuses */}
        <div className="relative">
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
            Set bonuses · 套装
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {stats.bonuses.map((b) => (
              <li key={b.id}>
                <BonusTile bonus={b} theme={t} />
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Recent medals strip */}
      {stats.badges.length > 0 && (
        <div className="mt-4">
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
            本季 · {stats.badges.length} 枚
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {stats.badges
              .slice()
              .sort((a, b) => (a.date < b.date ? 1 : -1))
              .map((b, i) => (
                <SealedMedal
                  key={`${b.date}-${b.type}-${b.level}-${i}`}
                  theme={t}
                  rank={b.rank}
                  label={`${b.type[0].toUpperCase()}${b.type.slice(1)} · HSK ${b.level}`}
                  sub={b.date.slice(5)}
                />
              ))}
          </div>
        </div>
      )}

      {stats.badges.length === 0 && (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-background/60 px-4 py-8 text-center text-sm">
          <div className="font-hanzi text-3xl text-muted-foreground mb-2">
            {t.motif}
          </div>
          <div className="font-bold mb-1">这一季还空着</div>
          <div className="text-xs text-muted-foreground">
            跑一次每日挑战，第一枚{t.motif}章就归你了。
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Subcomponents ─────────────────────────────────────────────

function SeasonSeal({ theme, size = 64 }: { theme: SeasonTheme; size?: number }) {
  return (
    <div
      className="grid place-items-center rounded-2xl font-hanzi text-white shrink-0 relative"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, var(--${theme.color}) 0%, var(--${theme.color}-deep, var(--${theme.color})) 100%)`,
        boxShadow: `0 7px 15px -5px var(--${theme.color}-deep, var(--${theme.color})), inset 0 1px 0 rgba(255,255,255,0.3)`,
        fontWeight: 700,
        fontSize: size * 0.5,
      }}
      aria-hidden
    >
      {theme.motif}
      <span
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0 6px, transparent 6px 12px)",
        }}
      />
    </div>
  );
}

function Tally({
  label,
  emoji,
  value,
  tint,
}: {
  label: string;
  emoji: string;
  value: number;
  tint: SeasonTheme;
}) {
  return (
    <div className="rounded-2xl bg-background/85 border border-border px-3 py-2.5 text-center">
      <div className="text-base" aria-hidden>
        {emoji}
      </div>
      <div className="text-2xl font-extrabold tabular-nums leading-none mt-1">
        {value}
      </div>
      <div
        className="text-[10px] uppercase tracking-[0.22em] font-bold mt-1"
        style={{ color: `var(--${tint.color}-deep, var(--${tint.color}))` }}
      >
        {label}
      </div>
    </div>
  );
}

function BonusTile({ bonus, theme }: { bonus: SetBonus; theme: SeasonTheme }) {
  return (
    <div
      className={`rounded-2xl border-2 p-3 transition-colors ${
        bonus.unlocked
          ? "bg-background/90"
          : "bg-background/60 border-dashed"
      }`}
      style={
        bonus.unlocked
          ? { borderColor: `var(--${theme.color}-deep, var(--${theme.color}))` }
          : undefined
      }
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg" aria-hidden>
          {bonus.icon}
        </span>
        <span className="text-xs font-extrabold tracking-tight">
          {bonus.zh}
        </span>
        {bonus.unlocked && (
          <span
            className="ml-auto text-[9px] uppercase tracking-[0.18em] font-extrabold px-1.5 py-0.5 rounded-full text-white"
            style={{
              background: `var(--${theme.color}-deep, var(--${theme.color}))`,
            }}
          >
            ✓ unlocked
          </span>
        )}
      </div>
      <div className="text-[11px] text-muted-foreground leading-snug mb-2">
        {bonus.desc}
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full transition-all duration-700"
            style={{
              width: `${bonus.progress * 100}%`,
              background: bonus.unlocked
                ? `var(--${theme.color}-deep, var(--${theme.color}))`
                : "var(--muted-foreground)",
            }}
          />
        </div>
        <span className="text-[10px] tabular-nums font-bold text-muted-foreground shrink-0">
          {bonus.detail}
        </span>
      </div>
    </div>
  );
}

function SealedMedal({
  theme,
  rank,
  label,
  sub,
}: {
  theme: SeasonTheme;
  rank: 1 | 2 | 3;
  label: string;
  sub: string;
}) {
  const ring =
    rank === 1
      ? "#d4a437"  // gold
      : rank === 2
        ? "#9aa1ad" // silver
        : "#a96d3a"; // bronze
  return (
    <div
      className="shrink-0 w-[112px] rounded-2xl border-2 bg-background/90 p-2.5 text-center relative overflow-hidden"
      style={{ borderColor: ring }}
    >
      <div
        className="mx-auto grid place-items-center w-12 h-12 rounded-xl font-hanzi text-white mb-1.5 relative"
        style={{
          background: `linear-gradient(135deg, var(--${theme.color}) 0%, var(--${theme.color}-deep, var(--${theme.color})) 100%)`,
          boxShadow: `0 5px 9px -3px ${ring}, inset 0 1px 0 rgba(255,255,255,0.3)`,
          fontWeight: 700,
          fontSize: 24,
        }}
        aria-hidden
      >
        {theme.motif}
        <span
          className="absolute -top-1 -right-1 text-base"
          aria-hidden
        >
          {rank === 1 ? "金" : rank === 2 ? "银" : "铜"}
        </span>
      </div>
      <div className="text-[10px] font-extrabold tracking-tight truncate">
        {label}
      </div>
      <div className="text-[9px] text-muted-foreground tabular-nums">
        {sub}
      </div>
    </div>
  );
}
