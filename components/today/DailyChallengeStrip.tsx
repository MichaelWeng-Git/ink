"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { todayType, type ChallengeType } from "@/lib/daily-challenge";

const CHALLENGE_LABEL: Record<ChallengeType, { zh: string; en: string }> = {
  vocab:   { zh: "词义",    en: "Vocab" },
  reading: { zh: "句子填空", en: "Sentence fill" },
  writing: { zh: "拼音",    en: "Pinyin" },
  mixed:   { zh: "综合",    en: "Mixed" },
};

function timeToMidnight(): string {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const ms = next.getTime() - now.getTime();
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/**
 * The Daily Challenge banner on /today. Promoted out of the /game grid
 * (where it was just another tile among 5) and onto the daily home page
 * — that's where a "daily" feature actually belongs and where it can
 * actually drive return visits.
 *
 * Anatomy:
 *   ┌───────────────────────────────────────────╮
 *   │ 挑 │ 每日挑战 · DAILY CHALLENGE          │ → │
 *   │   │ 句子填空 · One round · Resets 4h 12m │   │
 *   └───────────────────────────────────────────╯
 *
 * Compact (single row), but visually distinct from the section banner
 * below it (different gradient, different icon). Tap → /challenge → run.
 * Countdown ticks every 30s.
 */
export default function DailyChallengeStrip() {
  const [mounted, setMounted] = useState(false);
  const [type, setType] = useState<ChallengeType>("vocab");
  const [resetIn, setResetIn] = useState("");

  useEffect(() => {
    setMounted(true);
    setType(todayType());
    setResetIn(timeToMidnight());
    const tick = setInterval(() => setResetIn(timeToMidnight()), 30_000);
    return () => clearInterval(tick);
  }, []);

  const label = CHALLENGE_LABEL[type];

  return (
    <Link
      href="/challenge"
      className="group block mb-5 rounded-2xl overflow-hidden p-3.5 sm:p-4 text-white relative"
      style={{
        background: "linear-gradient(120deg, var(--apricot-deep) 0%, var(--apricot) 100%)",
        boxShadow: "0 7px 15px -5px color-mix(in oklab, var(--apricot-deep) 60%, black), 0 12px 28px -10px color-mix(in oklab, var(--apricot) 50%, transparent)",
      }}
    >
      {/* Big faded "日" peeking — premium texture */}
      <span
        aria-hidden
        className="absolute select-none pointer-events-none text-white/15"
        style={{
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontSize: "clamp(96px, 22vw, 140px)",
          lineHeight: 0.85,
          fontWeight: 400,
          right: "-4px",
          top: "-12px",
          letterSpacing: "-0.05em",
        }}
      >
        日
      </span>

      <div className="relative flex items-center gap-3">
        {/* Icon tile */}
        <div
          aria-hidden
          className="grid place-items-center w-12 h-12 rounded-xl bg-white/15 font-hanzi text-2xl shrink-0 select-none"
          style={{ color: "white", fontWeight: 700 }}
        >
          挑
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-[0.32em] text-white/75 font-extrabold mb-0.5">
            Daily challenge
          </div>
          <div className="text-base font-extrabold tracking-tight truncate">
            {mounted ? `${label.zh} · ${label.en}` : "Today's round"}
          </div>
          <div className="text-[11px] text-white/75 truncate">
            One round · resets in {mounted ? resetIn : "0h 0m"}
          </div>
        </div>

        <span
          className="shrink-0 grid place-items-center h-10 px-4 rounded-full bg-white text-xs font-extrabold tracking-tight group-hover:scale-[1.03] transition-transform"
          style={{ color: "var(--apricot-deep)" }}
        >
          Play →
        </span>
      </div>
    </Link>
  );
}
