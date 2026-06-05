"use client";

import { useEffect, useState } from "react";
import { dueWords, getActivity, knownCount, useProgress } from "@/lib/progress";
import { readPlacement } from "@/lib/placement";

// Counts how many distinct days in the past N days had activity > 0.
function streakInWindow(activity: Record<string, number>, days = 30): number {
  if (!activity) return 0;
  return Object.values(activity).filter((n) => n > 0).length;
}

/**
 * The thin app-like "you are here" strip at the very top of /today.
 *
 * Four pills, one number each:
 *   Day N · X words known · HSK level · due today
 *
 * No streak shame — `Day N` is cumulative, not consecutive (can't break).
 */
export default function TodayStats() {
  const [mounted, setMounted] = useState(false);
  const [hsk, setHsk] = useState(1);

  useEffect(() => {
    setMounted(true);
    setHsk(readPlacement().unlocked);
    const onPlacement = () => setHsk(readPlacement().unlocked);
    window.addEventListener("ink:placement", onPlacement);
    return () => window.removeEventListener("ink:placement", onPlacement);
  }, []);

  // Recompute when progress changes (rateWord etc fire ink:progress).
  const known = useProgress(() => knownCount());
  const due = useProgress(() => dueWords().length);
  const days = useProgress((p) => streakInWindow(p.activity ?? {}));

  if (!mounted) {
    return <div className="h-[52px] rounded-2xl bg-surface/40" />;
  }

  return (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
      <Stat label="Day" value={days || 1} />
      <Stat label="Words" value={known} />
      <Stat label="HSK" value={hsk} />
      <Stat label="Due" value={due} accent={due > 0} />
    </div>
  );
}

function Stat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div
      className="card-float rounded-2xl px-2 py-2 text-center min-w-0"
      style={{
        background: accent ? "var(--breeze-soft)" : "var(--surface)",
      }}
    >
      <div
        className="text-[9px] uppercase tracking-[0.18em] font-bold mb-0.5 truncate"
        style={{
          color: accent ? "var(--breeze-deep)" : "var(--muted-foreground)",
        }}
      >
        {label}
      </div>
      <div
        className="text-lg font-extrabold tabular-nums leading-none"
        style={{
          color: accent ? "var(--breeze-deep)" : "var(--foreground)",
        }}
      >
        {value}
      </div>
    </div>
  );
}
