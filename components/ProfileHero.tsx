"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { knownCount, useProgress } from "@/lib/progress";
import { readPlacement } from "@/lib/placement";

/**
 * Big jade-tinted hero for /profile — mirrors the lesson hero pattern.
 * Shows the three numbers that matter most for "who you are as a learner":
 * words mastered, days you've shown up, HSK reached. Tap → drill into your
 * full collection.
 */
export default function ProfileHero() {
  const [mounted, setMounted] = useState(false);
  const [hsk, setHsk] = useState(1);

  useEffect(() => {
    setMounted(true);
    setHsk(readPlacement().unlocked);
  }, []);

  const known = useProgress(() => knownCount());
  const days = useProgress((p) =>
    Object.values(p.activity ?? {}).filter((n) => n > 0).length,
  );

  const k = mounted ? known : 0;
  const d = mounted ? days : 0;

  return (
    <Link
      href="/profile/words"
      className="card-float glass-pill-filled group block rounded-[28px] text-white p-7 sm:p-9"
    >
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-[0.22em] text-white/75 mb-3 font-bold">
            Your collection
          </div>

          <h2 className="text-3xl sm:text-[36px] font-extrabold tracking-tight leading-tight mb-5">
            What you&apos;ve made yours.
          </h2>

          {/* Stat row — three inline numbers, big and tabular */}
          <div className="flex items-end gap-6 mb-6 flex-wrap">
            <StatChip zh="字" label="Words" value={k} />
            <StatChip zh="天" label="Days" value={d || 1} />
            <StatChip zh="级" label="HSK" value={hsk} />
          </div>

          <span className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-white text-breeze-deep text-sm font-extrabold tracking-tight group-hover:scale-[1.02] transition-transform">
            {k === 0 ? "Collect your first word →" : "See your words →"}
          </span>
        </div>

        <span
          aria-hidden
          className="font-hanzi text-7xl sm:text-8xl text-white/85 leading-none select-none group-hover:rotate-[-4deg] transition-transform shrink-0"
          style={{ fontWeight: 600 }}
        >
          集
        </span>
      </div>
    </Link>
  );
}

function StatChip({ zh, label, value }: { zh: string; label: string; value: number }) {
  return (
    <div>
      <div className="text-3xl sm:text-4xl font-extrabold tabular-nums leading-none">
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-[0.22em] text-white/70 font-bold mt-1">
        <span className="font-hanzi text-white/90 mr-1">{zh}</span>
        {label}
      </div>
    </div>
  );
}
