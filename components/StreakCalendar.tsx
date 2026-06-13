"use client";

import { useEffect, useMemo, useState } from "react";
import { getStreakRecord, useStreakState } from "@/lib/streak";

/**
 * StreakCalendar — month-grid overlay opened by tapping the streak
 * chip. Shows which days the user actually practised (cinnabar dots),
 * which days a freeze card saved (breeze-blue snow dots), and today's
 * outline. "14 个亮格子" beats the number 14 for making a streak feel
 * like an asset worth protecting.
 *
 * Pure client overlay — closes on backdrop tap or ✕. Month nav goes
 * back as far as the stored history (we keep ~400 days).
 */
export default function StreakCalendar({ onClose }: { onClose: () => void }) {
  const { count, litToday } = useStreakState();
  // Month being displayed — 0 = current month, 1 = last month…
  const [monthsBack, setMonthsBack] = useState(0);

  const { logged, protectedDays } = useMemo(() => {
    const rec = getStreakRecord();
    return {
      logged: new Set(rec.days),
      protectedDays: new Set(rec.freezes?.protected ?? []),
    };
  }, []);

  // Esc to close.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const now = new Date();
  const view = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  const year = view.getFullYear();
  const month = view.getMonth();
  const monthLabel = view.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first column offset (getDay: 0=Sun..6=Sat → Mon=0..Sun=6).
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7;

  const fmt = (d: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const todayStr = fmt(now.getDate());
  const isCurrentMonth = monthsBack === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Streak calendar"
      className="fixed inset-0 z-[70] grid place-items-center px-5 fade-in"
      style={{ background: "rgba(15,18,28,0.55)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-surface p-5 pop"
        style={{
          border: "2px solid var(--foreground)",
          boxShadow: "0 5px 0 var(--foreground), 0 24px 50px -20px rgba(0,0,0,0.45)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — flame count + close */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.32em] font-extrabold text-muted-foreground mb-0.5">
              Streak
            </div>
            <div className="text-2xl font-extrabold tracking-tight leading-none">
              {count} {count === 1 ? "day" : "days"}
              {litToday ? " 🔥" : ""}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="press grid place-items-center w-9 h-9 rounded-full"
            style={{ background: "var(--muted)", color: "var(--foreground)" }}
          >
            ✕
          </button>
        </div>

        {/* Month nav */}
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => setMonthsBack((m) => Math.min(m + 1, 13))}
            aria-label="Previous month"
            className="press grid place-items-center w-8 h-8 rounded-full text-sm font-extrabold"
            style={{ background: "var(--muted)" }}
          >
            ←
          </button>
          <div className="text-sm font-extrabold tracking-tight">{monthLabel}</div>
          <button
            type="button"
            onClick={() => setMonthsBack((m) => Math.max(m - 1, 0))}
            disabled={isCurrentMonth}
            aria-label="Next month"
            className="press grid place-items-center w-8 h-8 rounded-full text-sm font-extrabold"
            style={{
              background: "var(--muted)",
              opacity: isCurrentMonth ? 0.4 : 1,
              cursor: isCurrentMonth ? "not-allowed" : "pointer",
            }}
          >
            →
          </button>
        </div>

        {/* Weekday header (Monday-first) */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <div
              key={i}
              className="text-center text-[10px] font-extrabold text-muted-foreground"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Day grid */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDow }).map((_, i) => (
            <div key={`pad-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const d = i + 1;
            const key = fmt(d);
            const isLogged = logged.has(key);
            const isProtected = !isLogged && protectedDays.has(key);
            const isToday = isCurrentMonth && key === todayStr;
            return (
              <div
                key={key}
                aria-label={
                  isLogged
                    ? `${key} — practised`
                    : isProtected
                      ? `${key} — saved by a freeze`
                      : key
                }
                className="grid place-items-center rounded-xl text-[12px] font-bold tabular-nums"
                style={{
                  aspectRatio: "1 / 1",
                  background: isLogged
                    ? "var(--cinnabar)"
                    : isProtected
                      ? "var(--breeze-soft)"
                      : "var(--muted)",
                  color: isLogged
                    ? "#fff"
                    : isProtected
                      ? "var(--breeze-deep)"
                      : "var(--muted-foreground)",
                  outline: isToday ? "2.5px solid var(--foreground)" : "none",
                  outlineOffset: -2.5,
                }}
              >
                {isProtected ? "❄" : d}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 text-[10px] font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded" style={{ background: "var(--cinnabar)" }} />
            Practised
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded grid place-items-center text-[8px]" style={{ background: "var(--breeze-soft)", color: "var(--breeze-deep)" }}>❄</span>
            Freeze saved
          </span>
        </div>
      </div>
    </div>
  );
}
