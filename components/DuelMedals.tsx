"use client";

import {
  useDuelSeasons,
  monthLabel,
  currentMonthKey,
  type ArchivedSeason,
  type SeasonBadge,
} from "@/lib/duel-seasons";

/**
 * Duel medals — month-by-month achievement display, Apple-Watch style.
 *
 * Two zones:
 *   1. Hero — the current month (live). Big ring with the user's
 *      matches-played count, "Participation locked in once you play
 *      one match" hint, current win/loss split. The ring visually
 *      "fills" as matches stack up.
 *   2. Past months grid — circular badges, 3 per row. Each badge has
 *      a concentric coloured ring (gold/silver/bronze for top 3,
 *      cinnabar for participation, grey for "no match that month").
 *      Month label sits below. Same look-and-feel Apple Watch uses
 *      for closed-rings + achievement medals.
 */

const BADGE_VIS: Record<
  SeasonBadge,
  { ring: string; deep: string; label: string }
> = {
  gold: {
    ring: "linear-gradient(135deg, #ffe27a 0%, #d18a0e 100%)",
    deep: "#9b6e0a",
    label: "Gold",
  },
  silver: {
    ring: "linear-gradient(135deg, #ececf2 0%, #8e8c9b 100%)",
    deep: "#5a5867",
    label: "Silver",
  },
  bronze: {
    ring: "linear-gradient(135deg, #e0a373 0%, #8c5630 100%)",
    deep: "#6a3f22",
    label: "Bronze",
  },
  participation: {
    ring: "linear-gradient(135deg, #f48d75 0%, #b54a36 100%)",
    deep: "#7a2c1f",
    label: "Played",
  },
};

export default function DuelMedals() {
  const s = useDuelSeasons();
  const thisMonth = monthLabel(currentMonthKey());
  const { current, history } = s;

  // Ring fill is purely visual — caps at 30 matches so the ring "closes"
  // for an active month even if you only played the league once a day.
  const ringPct = Math.min(100, Math.round((current.matches / 30) * 100));

  return (
    <div>
      {/* ── Current season hero ─────────────────────────────────── */}
      <section
        className="rounded-3xl p-5 mb-6 relative overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, var(--cinnabar-deep) 0%, var(--cinnabar) 100%)",
          color: "white",
          boxShadow:
            "0 12px 28px -10px rgba(200,54,45,0.4), inset 0 1px 0 rgba(255,255,255,0.18)",
        }}
      >
        <div
          className="text-[10px] uppercase tracking-[0.42em] font-extrabold mb-1"
          style={{ color: "rgba(255,255,255,0.7)" }}
        >
          This season
        </div>
        <div className="text-xl font-extrabold tracking-tight mb-4">
          {thisMonth}
        </div>

        <div className="flex items-center gap-5">
          {/* Live ring — fills as matches accumulate this month */}
          <ProgressRing
            pct={ringPct}
            label={String(current.matches)}
            sub="games"
            color="#ffd57a"
            track="rgba(255,255,255,0.18)"
            size={104}
          />

          <div className="flex-1 min-w-0">
            <div className="grid grid-cols-3 gap-2 text-center">
              <Stat label="W" value={current.won} color="#9be6a5" />
              <Stat label="L" value={current.lost} color="#ffb3a0" />
              <Stat label="D" value={current.draw} color="#ffd57a" />
            </div>
            <p
              className="text-[11px] mt-3 leading-relaxed"
              style={{ color: "rgba(255,255,255,0.8)" }}
            >
              {current.matches === 0
                ? "Play one match this month and a Participation badge is yours."
                : "Participation badge ✓ secured. Top 3 at month-end → 🥇🥈🥉"}
            </p>
          </div>
        </div>
      </section>

      {/* ── Past seasons grid ───────────────────────────────────── */}
      <div className="flex items-baseline justify-between mb-3 px-1">
        <div className="text-[11px] uppercase tracking-[0.32em] font-extrabold text-muted-foreground">
          Past months
        </div>
        <div className="text-[11px] tabular-nums text-muted-foreground">
          {history.length} {history.length === 1 ? "badge" : "badges"}
        </div>
      </div>

      {history.length === 0 ? (
        <div
          className="rounded-2xl px-4 py-6 text-center"
          style={{
            background: "var(--surface)",
            border: "1px dashed var(--border)",
          }}
        >
          <p className="text-sm text-muted-foreground leading-relaxed">
            No past seasons yet. Once this month ends, your{" "}
            {current.matches > 0 ? "Participation badge" : "first badge"} lands here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {history.map((h) => (
            <BadgeTile key={h.key} season={h} />
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div>
      <div
        className="text-2xl font-extrabold tabular-nums leading-none"
        style={{ color }}
      >
        {value}
      </div>
      <div
        className="text-[10px] uppercase tracking-[0.32em] font-extrabold mt-1"
        style={{ color: "rgba(255,255,255,0.65)" }}
      >
        {label}
      </div>
    </div>
  );
}

function BadgeTile({ season }: { season: ArchivedSeason }) {
  const vis = BADGE_VIS[season.badge];
  const month = monthLabel(season.key);
  // Show abbreviated month "Jun 2026" rather than full
  const abbrev = month.replace(/^(.{3}).+ (\d+)$/, "$1 $2");
  return (
    <div className="text-center">
      <AppleWatchBadge ring={vis.ring} deep={vis.deep} kind={season.badge} />
      <div className="text-[11px] font-extrabold tracking-tight mt-2 truncate">
        {abbrev}
      </div>
      <div
        className="text-[9px] uppercase tracking-[0.22em] font-bold"
        style={{ color: vis.deep }}
      >
        {vis.label}
      </div>
    </div>
  );
}

/**
 * Apple-Watch-style achievement medal — concentric coloured ring with
 * an inner disc holding a tier glyph. Visual reference: iOS Activity
 * app's award medals.
 */
function AppleWatchBadge({
  ring,
  deep,
  kind,
  size = 76,
}: {
  ring: string;
  deep: string;
  kind: SeasonBadge;
  size?: number;
}) {
  return (
    <div
      className="mx-auto grid place-items-center rounded-full relative"
      style={{
        width: size,
        height: size,
        background: ring,
        boxShadow: `0 8px 20px -6px ${deep}90, inset 0 0 0 2px rgba(255,255,255,0.35)`,
      }}
      aria-hidden
    >
      {/* Inner disc */}
      <div
        className="rounded-full grid place-items-center"
        style={{
          width: size * 0.62,
          height: size * 0.62,
          background: "rgba(255,255,255,0.95)",
          boxShadow: "inset 0 -2px 6px rgba(0,0,0,0.08)",
          color: deep,
          fontWeight: 800,
        }}
      >
        {/* Tier glyph — different per medal kind */}
        {kind === "gold" && (
          <span className="font-hanzi" style={{ fontSize: size * 0.3 }}>
            金
          </span>
        )}
        {kind === "silver" && (
          <span className="font-hanzi" style={{ fontSize: size * 0.3 }}>
            银
          </span>
        )}
        {kind === "bronze" && (
          <span className="font-hanzi" style={{ fontSize: size * 0.3 }}>
            铜
          </span>
        )}
        {kind === "participation" && (
          <svg
            viewBox="0 0 24 24"
            width={size * 0.4}
            height={size * 0.4}
            aria-hidden
          >
            {/* Two crossed swords — "you showed up to the fight" */}
            <g stroke={deep} strokeWidth={2} strokeLinecap="round" fill="none">
              <path d="M5 5 L 17 17" />
              <path d="M19 5 L 7 17" />
              <path d="M3 5 L 7 5 M5 3 L 5 7" />
              <path d="M21 5 L 17 5 M19 3 L 19 7" />
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}

/**
 * Apple-Watch-style activity ring + center label. Used for the
 * current-season hero. Pure SVG so it animates smoothly via stroke-
 * dashoffset and tints with any colour passed in.
 */
function ProgressRing({
  pct,
  label,
  sub,
  color,
  track,
  size,
}: {
  pct: number;
  label: string;
  sub?: string;
  color: string;
  track: string;
  size: number;
}) {
  const stroke = size * 0.12;
  const radius = (size - stroke) / 2;
  const c = 2 * Math.PI * radius;
  const dash = (Math.max(0, Math.min(100, pct)) / 100) * c;
  const center = size / 2;
  return (
    <div
      className="shrink-0 relative grid place-items-center"
      style={{ width: size, height: size }}
      aria-label={`${label} ${sub ?? ""}`}
    >
      <svg width={size} height={size} aria-hidden>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          transform={`rotate(-90 ${center} ${center})`}
          style={{ transition: "stroke-dasharray 600ms ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div
            className="text-2xl font-extrabold tabular-nums leading-none"
            style={{ color: "white" }}
          >
            {label}
          </div>
          {sub && (
            <div
              className="text-[9px] uppercase tracking-[0.32em] font-extrabold mt-0.5"
              style={{ color: "rgba(255,255,255,0.7)" }}
            >
              {sub}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
