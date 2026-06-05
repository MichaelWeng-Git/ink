"use client";

import { useEffect, useState } from "react";
import { calendarFor, type DayCell } from "@/lib/daily-challenge";

const TYPE_TINT: Record<string, string> = {
  vocab: "var(--cinnabar)",
  reading: "var(--sky)",
  writing: "var(--plum)",
  mixed: "var(--jade)",
};

export default function ChallengeCalendar({ days = 30 }: { days?: number }) {
  const [mounted, setMounted] = useState(false);
  const [cells, setCells] = useState<DayCell[]>([]);

  useEffect(() => {
    setMounted(true);
    setCells(calendarFor(days));
    const onUpdate = () => setCells(calendarFor(days));
    window.addEventListener("storage", onUpdate);
    return () => window.removeEventListener("storage", onUpdate);
  }, [days]);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-44" />;
  }

  const completed = cells.filter((c) => c.runs.length > 0).length;
  const today = cells[cells.length - 1];

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
      <div className="flex items-end justify-between mb-5 flex-wrap gap-2">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">
            Last {days} days
          </div>
          <h3 className="text-2xl font-extrabold tracking-tight">
            {completed} day{completed === 1 ? "" : "s"} completed
          </h3>
        </div>
        <Legend />
      </div>

      <div className="grid grid-cols-10 sm:grid-cols-15 md:grid-cols-15 gap-1.5">
        {cells.map((c) => (
          <Cell key={c.date} cell={c} isToday={c === today} />
        ))}
      </div>
    </section>
  );
}

function Cell({ cell, isToday }: { cell: DayCell; isToday: boolean }) {
  const completed = cell.runs.length > 0;
  const types = Array.from(new Set(cell.runs.map((r) => r.type)));
  // Background: if multiple challenge types in one day, gradient; otherwise solid tint
  let bg = "var(--background)";
  let border = "var(--border)";
  if (completed) {
    if (types.length === 1) {
      bg = TYPE_TINT[types[0]] ?? "var(--cinnabar)";
      border = "transparent";
    } else {
      bg = `linear-gradient(135deg, ${types.map((t) => TYPE_TINT[t]).join(", ")})`;
      border = "transparent";
    }
  }
  return (
    <div
      title={`${cell.date}${completed ? ` · ${cell.runs.length} run${cell.runs.length === 1 ? "" : "s"}` : ""}`}
      className={`aspect-square rounded-xl transition-transform hover:scale-110 ${
        isToday ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface" : ""
      }`}
      style={{
        background: bg,
        border: `1px solid ${border}`,
      }}
    >
      {cell.bestBadge && (
        <div className="w-full h-full grid place-items-center text-[10px] leading-none">
          {cell.bestBadge.rank === 1 ? "金" : cell.bestBadge.rank === 2 ? "银" : "铜"}
        </div>
      )}
    </div>
  );
}

function Legend() {
  return (
    <div className="flex items-center gap-3 text-[10px] text-muted-foreground font-semibold uppercase tracking-[0.12em]">
      <span className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-lg" style={{ background: TYPE_TINT.vocab }} />
        词汇
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-lg" style={{ background: TYPE_TINT.reading }} />
        阅读
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-lg" style={{ background: TYPE_TINT.writing }} />
        写作
      </span>
    </div>
  );
}
