"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dueWords, useProgress } from "@/lib/progress";

/**
 * Big actionable hero for /practice — mirrors TodayLessonHero's role on
 * /today. Unified to breeze (the app's signature ink-blue) — every page
 * hero uses the same primary color now so navigation reads as one product.
 */
export default function PracticeHero() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const due = useProgress(() => dueWords().length);

  const dueNow = mounted ? due : 0;
  const headline = dueNow > 0 ? "Practice now." : "Practice anyway.";
  const subline =
    dueNow > 0
      ? `${dueNow} card${dueNow === 1 ? "" : "s"} due. ~5 minutes.`
      : "Nothing's due — pull a fresh round of mixed reviews.";

  return (
    <Link
      href="/practice/session"
      className="card-float glass-pill-filled group block rounded-[28px] text-white p-7 sm:p-9"
    >
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-[0.22em] text-white/75 mb-3 font-bold">
            练 · Practice · ~5 min
          </div>

          <h2 className="text-3xl sm:text-[36px] font-extrabold tracking-tight leading-tight mb-3">
            {headline}
          </h2>

          <p className="text-white/85 text-sm sm:text-base leading-relaxed max-w-md mb-6">
            {subline}
          </p>

          <span className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-white text-breeze-deep text-sm font-extrabold tracking-tight group-hover:scale-[1.02] transition-transform">
            Start session →
          </span>
        </div>

        <span
          aria-hidden
          className="font-hanzi text-7xl sm:text-8xl text-white/85 leading-none select-none group-hover:rotate-[-4deg] transition-transform shrink-0"
          style={{ fontWeight: 600 }}
        >
          练
        </span>
      </div>
    </Link>
  );
}
