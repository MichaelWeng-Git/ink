"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@/lib/progress";
import {
  currentScore,
  snapshotToday,
  weekDelta,
} from "@/lib/mandarin-score";
import { readRegion, getRegion, type RegionId } from "@/lib/regions";

export default function MandarinScore() {
  const [mounted, setMounted] = useState(false);
  const [regionId, setRegionId] = useState<RegionId | null>(null);
  // Re-render when progress changes
  useProgress((p) => p);

  useEffect(() => {
    setMounted(true);
    setRegionId(readRegion());
    const refresh = () => setRegionId(readRegion());
    window.addEventListener("ink:region", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:region", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-44 mb-6" />;
  }

  const s = currentScore();
  // Snapshot today's total so the week-delta has data tomorrow
  snapshotToday(s.total);
  const delta = weekDelta(s.total);

  // How does my score compare to the cohort mean?
  const aheadByPct = s.percentile - 50; // signed
  const cohortLabel =
    aheadByPct >= 5
      ? `比 HSK ${s.level} 同级 ${s.percentile}% 高`
      : aheadByPct <= -5
        ? `同级 ${100 - s.percentile}% 在你前面，追得上`
        : "和同级齐平";

  const cohortPosPct = Math.max(
    4,
    Math.min(96, Math.round(((s.total - 0) / 3200) * 100)),
  );
  const cohortMeanPct = Math.max(
    4,
    Math.min(96, Math.round((s.cohortMean / 3200) * 100)),
  );

  const region = getRegion(regionId);
  const regionPct =
    region?.targetScore != null
      ? Math.max(4, Math.min(96, Math.round((region.targetScore / 3200) * 100)))
      : null;
  const regionGap =
    region?.targetScore != null ? s.total - region.targetScore : null;

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 sm:p-7 mb-6 relative overflow-hidden">
      {/* Subtle ink wash */}
      <span
        aria-hidden
        className="absolute -right-10 -top-10 w-44 h-44 rounded-full pointer-events-none opacity-[0.07]"
        style={{
          background: "radial-gradient(circle, var(--foreground) 0%, transparent 70%)",
        }}
      />

      <div className="relative flex items-start justify-between gap-4 flex-wrap mb-5">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-[0.28em] text-muted-foreground font-bold mb-1.5">
            Mandarin Power
          </div>
          <div className="flex items-baseline gap-3 flex-wrap">
            <div
              className="text-[64px] sm:text-[80px] font-extrabold tabular-nums leading-none tracking-tight"
              style={{ fontWeight: 900 }}
            >
              {s.total}
            </div>
            <div className="text-sm text-muted-foreground font-semibold tabular-nums">
              / 3200
            </div>
            {delta !== 0 && (
              <span
                className={`inline-flex items-center gap-0.5 text-xs font-extrabold tabular-nums px-2 py-1 rounded-full ${
                  delta > 0
                    ? "bg-jade-soft/60 text-jade-deep"
                    : "bg-cinnabar-soft/60 text-cinnabar-deep"
                }`}
                title="Change in the last 7 days"
              >
                <span aria-hidden>{delta > 0 ? "▲" : "▼"}</span>
                {delta > 0 ? "+" : ""}
                {delta}
                <span className="opacity-70 ml-1">本周</span>
              </span>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1">
            HSK {s.level} cohort
          </div>
          <div className="text-sm font-extrabold tabular-nums">
            avg {s.cohortMean}
          </div>
        </div>
      </div>

      {/* Cohort bar: you marker vs cohort mean */}
      <div className="relative mb-5">
        <div className="relative h-2 rounded-full bg-muted overflow-visible">
          {/* Filled portion up to your score */}
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-foreground/85 transition-all duration-700 ease-out"
            style={{ width: `${cohortPosPct}%` }}
          />
          {/* Cohort mean tick */}
          <div
            className="absolute -top-1 h-4 w-[2px] bg-muted-foreground/70"
            style={{ left: `calc(${cohortMeanPct}% - 1px)` }}
            title={`Cohort average · ${s.cohortMean}`}
          />
          {/* Region target tick — colored, distinguishable from cohort */}
          {regionPct !== null && region && (
            <div
              className="absolute -top-2 h-6 w-[2px] bg-cinnabar"
              style={{ left: `calc(${regionPct}% - 1px)` }}
              title={`${region.name.en} target · ${region.targetScore}`}
            />
          )}
          {/* You marker */}
          <div
            className="absolute -top-1.5 w-3 h-5 -ml-1.5 rounded-lg bg-foreground border-2 border-background"
            style={{ left: `${cohortPosPct}%` }}
            title={`You · ${s.total}`}
          />
        </div>
        <div className="flex justify-between mt-1.5 text-[10px] text-muted-foreground font-semibold tabular-nums">
          <span>0</span>
          <span className="text-foreground font-extrabold">{cohortLabel}</span>
          <span>3200</span>
        </div>

        {/* Region line — only if user picked a region with a target */}
        {region && region.targetScore !== null && regionGap !== null && (
          <div className="mt-3 rounded-xl border border-cinnabar/30 bg-cinnabar-soft/40 px-3 py-2 text-xs flex items-center gap-2">
            <span aria-hidden>{region.flag}</span>
            <span className="font-bold text-cinnabar-deep min-w-0 truncate">
              {region.name.en}
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground truncate">
              {region.exam} ≈ {region.targetScore}
            </span>
            <span
              className={`ml-auto font-extrabold tabular-nums shrink-0 ${
                regionGap >= 0 ? "text-jade-deep" : "text-cinnabar-deep"
              }`}
            >
              {regionGap >= 0 ? `+${regionGap}` : regionGap}
            </span>
          </div>
        )}
        {!region && (
          <div className="mt-3 text-[11px] text-muted-foreground">
            <a
              href="/settings"
              className="underline underline-offset-2 hover:text-foreground font-semibold"
            >
              Pick your region
            </a>{" "}
            to see your local exam target on this bar.
          </div>
        )}
      </div>

      {/* Breakdown — five tiny meters */}
      <div className="grid grid-cols-5 gap-2">
        <Meter label="词汇" value={s.vocab} max={1500} />
        <Meter label="准确" value={s.accuracy} max={400} />
        <Meter label="等级" value={s.level} max={900} />
        <Meter
          label="连胜"
          value={s.streak}
          max={200}
          sub={`${s.streakDays}天`}
        />
        <Meter label="活跃" value={s.consistency} max={200} />
      </div>
    </section>
  );
}

function Meter({
  label,
  value,
  max,
  sub,
}: {
  label: string;
  value: number;
  max: number;
  sub?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-bold">
          {label}
        </span>
        <span className="text-[10px] tabular-nums text-muted-foreground font-semibold">
          {sub ?? `${value}/${max}`}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full bg-foreground/80 transition-all duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
