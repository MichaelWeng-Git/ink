"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  todayType,
  label,
  totalCompletions,
  medalCounts,
  type ChallengeType,
} from "@/lib/daily-challenge";

const TYPE_TINT: Record<ChallengeType, { chip: string }> = {
  vocab:   { chip: "bg-cinnabar-soft text-cinnabar-deep" },
  reading: { chip: "bg-sky-soft text-sky-deep" },
  writing: { chip: "bg-plum-soft text-plum" },
  mixed:   { chip: "bg-jade-soft text-jade-deep" },
};

export default function ChallengeHero() {
  const [mounted, setMounted] = useState(false);
  const [total, setTotal] = useState(0);
  const [medals, setMedals] = useState({ gold: 0, silver: 0, bronze: 0, total: 0 });

  useEffect(() => {
    setMounted(true);
    const refresh = () => {
      setTotal(totalCompletions());
      setMedals(medalCounts());
    };
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const type = todayType();
  const t = TYPE_TINT[type];
  const labels = label(type);

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <span
            className={`inline-block text-[10px] uppercase tracking-[0.22em] font-bold px-2.5 py-1 rounded-full ${t.chip} mb-3`}
          >
            Today · {labels.en}
          </span>
          <h1 className="text-3xl sm:text-[40px] font-extrabold tracking-tight leading-tight">
            Daily challenge
          </h1>
        </div>
        <Link
          href="/challenge/play"
          className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-foreground text-background text-sm font-bold hover:brightness-110 active:scale-[0.97] transition-all"
        >
          Start →
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        <Stat label="Done" value={mounted ? total : "—"} />
        <Stat label="Gold" value={mounted ? medals.gold : "—"} accent="text-[#c98a18]" />
        <Stat label="Silver" value={mounted ? medals.silver : "—"} accent="text-[#7a7a86]" />
        <Stat label="Bronze" value={mounted ? medals.bronze : "—"} accent="text-[#8c5630]" />
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <div className="rounded-xl bg-background border border-border px-3 py-3 text-center">
      <div
        className={`text-[10px] uppercase tracking-[0.18em] font-semibold mb-1 ${
          accent ?? "text-muted-foreground"
        }`}
      >
        {label}
      </div>
      <div className="text-2xl font-extrabold tabular-nums leading-none">
        {value}
      </div>
    </div>
  );
}
