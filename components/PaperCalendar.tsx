"use client";

import { useProgress, getActivity } from "@/lib/progress";

const COLS = 14; // last 14 days (2 weeks)

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PaperCalendar() {
  const activity = useProgress(() => getActivity());

  const days: { key: string; date: Date; count: number }[] = [];
  const now = new Date();
  for (let i = COLS - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    days.push({ key, date: d, count: activity[key] ?? 0 });
  }

  const active = days.filter((d) => d.count > 0).length;
  const fmt = (d: Date) =>
    d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-0.5">
            Practice paper
          </div>
          <div className="text-sm font-medium">
            <span className="font-extrabold text-base text-foreground">
              {active}
            </span>
            <span className="text-muted-foreground"> of last {COLS} days</span>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          {days[0] && days[days.length - 1]
            ? `${fmt(days[0].date)} – ${fmt(days[days.length - 1].date)}`
            : ""}
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const filled = d.count > 0;
          const isToday = i === days.length - 1;
          const intensity =
            d.count >= 20 ? 1 : d.count >= 10 ? 0.7 : d.count >= 1 ? 0.45 : 0;
          return (
            <div
              key={d.key}
              title={`${fmt(d.date)} — ${d.count} ${d.count === 1 ? "card" : "cards"}`}
              className={`aspect-square rounded-xl transition-all ${
                isToday ? "ring-2 ring-cinnabar/60 ring-offset-2 ring-offset-surface" : ""
              }`}
              style={{
                backgroundColor: filled
                  ? `color-mix(in srgb, var(--cinnabar) ${intensity * 100}%, transparent)`
                  : "var(--muted)",
                border: "1px solid var(--border)",
              }}
            />
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        <span>Less</span>
        <div className="flex gap-1">
          {[0, 0.45, 0.7, 1].map((i, k) => (
            <div
              key={k}
              className="w-3 h-3 rounded-lg border border-border"
              style={{
                backgroundColor:
                  i === 0
                    ? "var(--muted)"
                    : `color-mix(in srgb, var(--cinnabar) ${i * 100}%, transparent)`,
              }}
            />
          ))}
        </div>
        <span>More</span>
      </div>
    </div>
  );
}
