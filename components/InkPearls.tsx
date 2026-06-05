"use client";

import { useEffect, useState } from "react";
import { getActivity } from "@/lib/progress";

const DAYS = 7;

function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function shortDay(d: Date): string {
  return d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 1);
}

/**
 * A calm streak alternative: a row of 7 ink pearls, one per day of the past
 * week. Filled if you practiced that day, empty otherwise. No nag, no break,
 * no fire emoji.
 */
export default function InkPearls() {
  const [mounted, setMounted] = useState(false);
  const [activity, setActivity] = useState<Record<string, number>>({});

  useEffect(() => {
    setMounted(true);
    setActivity(getActivity());
    const refresh = () => setActivity(getActivity());
    window.addEventListener("ink:progress", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:progress", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  if (!mounted) {
    return <div className="h-[68px] rounded-2xl bg-surface border border-border" />;
  }

  const today = new Date();
  const days: { label: string; date: string; filled: boolean; isToday: boolean }[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dateKey(d);
    days.push({
      label: shortDay(d),
      date: key,
      filled: (activity[key] ?? 0) > 0,
      isToday: i === 0,
    });
  }
  const filledThisWeek = days.filter((d) => d.filled).length;
  const totalDays = Object.values(activity).filter((n) => n > 0).length;

  return (
    <section
      className="card-float rounded-2xl px-4 py-3 flex items-center gap-4"
      style={{
        background: "var(--apricot-soft)",
      }}
    >
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-[0.22em] text-apricot-deep font-bold mb-0.5">
          Showed up
        </div>
        <div className="text-base font-extrabold tabular-nums leading-none">
          {filledThisWeek}/{DAYS}
          <span className="text-[10px] text-muted-foreground font-semibold ml-1.5 align-middle">
            this week
          </span>
        </div>
      </div>

      <div className="flex-1 flex items-end justify-end gap-1.5">
        {days.map((d) => (
          <div key={d.date} className="flex flex-col items-center gap-1">
            <span
              aria-hidden
              className="block w-5 h-5 rounded-full transition-all"
              title={d.date}
              style={
                d.filled
                  ? {
                      background:
                        "radial-gradient(circle at 30% 30%, color-mix(in oklab, white 25%, var(--breeze)) 0%, var(--breeze-deep) 80%)",
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.5), 0 2px 6px -2px color-mix(in oklab, var(--breeze) 55%, transparent)",
                      outline: d.isToday
                        ? "2px solid color-mix(in oklab, var(--breeze) 50%, transparent)"
                        : "none",
                      outlineOffset: "2px",
                    }
                  : {
                      background: "transparent",
                      border: `1.5px dashed var(--border)`,
                      outline: d.isToday
                        ? "2px solid var(--breeze)"
                        : "none",
                      outlineOffset: "2px",
                    }
              }
            />
            <span
              className={`text-[9px] font-bold tabular-nums tracking-tight ${
                d.isToday ? "text-foreground" : "text-muted-foreground/70"
              }`}
            >
              {d.label}
            </span>
          </div>
        ))}
      </div>

      {totalDays > 0 && (
        <div className="hidden sm:block text-right shrink-0 pl-2 border-l border-border">
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
            Lifetime
          </div>
          <div className="text-base font-extrabold tabular-nums leading-none">
            {totalDays}
            <span className="text-[10px] text-muted-foreground font-semibold ml-1">
              days
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
