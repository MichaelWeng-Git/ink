"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProgress, mistakeList, mistakeCount, knownCount } from "@/lib/progress";
import { readPlacement } from "@/lib/placement";
import { hapticTap } from "@/lib/haptic";

/**
 * The Practice page, rebuilt to the user's sketch:
 *
 *   ╭───────────────────────────────────╮
 *   │  练习                  ┌────────┐ │   dark hero
 *   │  Start practice        │ Start  │ │   → starts from the mistake bank
 *   ╰───────────────────────────────────╯
 *   ┌──────────┐  ┌──────────┐
 *   │ 词汇      │  │ 错题本    │            three function buttons
 *   └──────────┘  └──────────┘
 *   ┌──────────┐
 *   │ 复习      │
 *   └──────────┘
 *   ┌───────────────────────────────────┐
 *   │ 错题趋势   line chart of mistakes  │
 *   └───────────────────────────────────┘
 */
export default function PracticeBoard() {
  const mistakes = useProgress(() => mistakeList());
  const mCount = useProgress(() => mistakeCount());
  const known = useProgress(() => knownCount());

  // Vocab should drop the user straight into the words of the HSK level
  // they're on, not a generic level picker.
  const [level, setLevel] = useState(1);
  useEffect(() => {
    setLevel(readPlacement().unlocked);
    const refresh = () => setLevel(readPlacement().unlocked);
    window.addEventListener("ink:placement", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:placement", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const vocabHref = `/words/hsk/${level}`;

  // Bucket mistakes by day (of their most recent miss) over the last 7
  // days for the trend chart. Rough but real — each tracked mistake
  // lands on the day it was last missed.
  const days: { key: string; label: string; count: number }[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push({
      key: d.toISOString().slice(0, 10),
      label: i === 0 ? "今" : d.toLocaleDateString("en", { weekday: "narrow" }),
      count: 0,
    });
  }
  const dayIndex = new Map(days.map((d, i) => [d.key, i]));
  for (const m of mistakes) {
    const key = new Date(m.lastMiss).toISOString().slice(0, 10);
    const i = dayIndex.get(key);
    if (i !== undefined) days[i].count += 1;
  }
  const weekMistakes = days.reduce((a, d) => a + d.count, 0);
  const maxCount = Math.max(1, ...days.map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Dark hero — Start practice (from the mistake bank) */}
      <section
        className="relative rounded-3xl overflow-hidden text-white"
        style={{
          background: `
            radial-gradient(at 90% 110%, color-mix(in oklab, var(--cinnabar) 45%, transparent) 0%, transparent 60%),
            radial-gradient(at 0% 0%, color-mix(in oklab, var(--sky) 40%, transparent) 0%, transparent 55%),
            linear-gradient(135deg, #1b2240 0%, #0d1124 100%)
          `,
          // Soft drop only — replaces the hard `0 6px 0` ledge that
          // showed as a rectangular slab on phones.
          boxShadow: "0 18px 36px -12px rgba(13,17,36,0.5), 0 4px 10px -4px rgba(13,17,36,0.25)",
        }}
      >
        <span
          aria-hidden
          className="absolute select-none pointer-events-none"
          style={{
            fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
            fontWeight: 400,
            fontSize: "clamp(150px, 38vw, 240px)",
            lineHeight: 0.7,
            color: "rgba(255,255,255,0.06)",
            right: "-4%",
            top: "-18%",
            transform: "rotate(-5deg)",
          }}
        >
          练
        </span>

        <div className="relative p-5 sm:p-6 flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="font-hanzi text-white/55 text-sm font-bold mb-0.5" style={{ fontWeight: 700 }}>
              练习
            </div>
            {/* Headline now reflects the actual count — "Fix 12 mistakes"
                instead of the generic "Start practice", so users with
                a backlog feel the urgency. Empty backlog falls back
                to "Practice mode" + a neutral sub. */}
            <h1 className="font-extrabold tracking-tight leading-none" style={{ fontSize: "clamp(28px, 6vw, 40px)", letterSpacing: "-0.03em" }}>
              {mCount > 0 ? `Fix ${mCount} mistake${mCount === 1 ? "" : "s"}` : "Practice mode"}
            </h1>
            <p className="text-[12px] text-white/55 mt-1.5">
              {mCount > 0
                ? "Run your error bank — one-tap study"
                : "Nothing in the mistake bank — pick a drill below."}
            </p>
          </div>
          <Link
            // ?go=study deep-links into MistakeBank's review flow so
            // hero tap = one tap → quiz. Without the param, opens
            // the list (used when empty so the user lands on the
            // explainer instead of an empty quiz).
            href={mCount > 0 ? "/mistakes?go=study" : "/mistakes"}
            onClick={hapticTap}
            className="press inline-flex items-center justify-center h-12 px-6 rounded-2xl bg-white text-[#0d1124] text-sm font-extrabold tracking-tight shrink-0"
            style={{ boxShadow: "0 5px 9px -3px rgba(0,0,0,0.25)" }}
          >
            {mCount > 0 ? <>Study&nbsp;<span className="text-base">→</span></> : <>Open&nbsp;<span className="text-base">→</span></>}
          </Link>
        </div>
      </section>

      {/* Function buttons */}
      <div className="grid grid-cols-2 gap-3.5">
        <FuncButton href={vocabHref}        hanzi="词" zh="词汇"   en="Vocabulary"   sub={`HSK ${level} · ${known} known`} tint="var(--jade)"     deep="var(--jade-deep)" />
        <FuncButton href="/practice/write"   hanzi="写" zh="写字"   en="Writing"      sub="trace by unit"               tint="var(--apricot, #f3b14a)" deep="var(--apricot-deep, #b87a14)" />
        <FuncButton href="/mistakes"         hanzi="错" zh="错题本" en="Mistake bank" sub={mCount > 0 ? `${mCount} to fix` : "all clear"} tint="var(--cinnabar)" deep="var(--cinnabar-deep)" />
        <FuncButton href="/practice/review"  hanzi="忆" zh="复习"   en="Review"       sub="SRS due cards"               tint="var(--sky)"      deep="var(--sky-deep)" />
        <FuncButton href="/practice/pinyin"  hanzi="音" zh="声调"   en="Tone drill"   sub="listen & pick"               tint="var(--plum)"     deep="var(--plum-deep)" />
      </div>

      {/* Mistake trend line chart */}
      <section
        className="rounded-3xl bg-surface p-5"
        style={{ border: "1px solid var(--border)", boxShadow: "0 5px 9px -3px var(--border)" }}
      >
        <div className="flex items-baseline justify-between mb-4">
          <div className="text-[10px] uppercase tracking-[0.28em] font-extrabold text-muted-foreground">
            Mistakes this week
          </div>
          <div className="text-sm font-extrabold tabular-nums">
            {weekMistakes}
            <span className="text-muted-foreground font-medium text-xs"> total</span>
          </div>
        </div>
        <MistakeChart days={days} maxCount={maxCount} />
      </section>
    </div>
  );
}

function FuncButton({
  href, hanzi, zh, en, sub, tint, deep,
}: {
  href: string; hanzi: string; zh: string; en: string; sub: string; tint: string; deep: string;
}) {
  return (
    <Link
      href={href}
      onClick={hapticTap}
      className="press rounded-3xl p-4 text-white relative overflow-hidden flex flex-col justify-between min-h-[110px]"
      style={{ background: tint, boxShadow: `0 6px 12px -4px ${deep}` }}
    >
      <span
        aria-hidden
        className="absolute font-hanzi select-none pointer-events-none"
        style={{ fontSize: 80, lineHeight: 1, color: "rgba(255,255,255,0.16)", right: -6, bottom: -14, fontWeight: 700 }}
      >
        {hanzi}
      </span>
      <div className="relative">
        <div className="text-[10px] uppercase tracking-[0.24em] font-extrabold text-white/75">{zh}</div>
        <div className="text-lg font-extrabold tracking-tight leading-tight">{en}</div>
      </div>
      <div className="relative text-[11px] font-bold text-white/80">{sub}</div>
    </Link>
  );
}

function MistakeChart({
  days, maxCount,
}: {
  days: { label: string; count: number }[];
  maxCount: number;
}) {
  const W = 320;
  const H = 110;
  const padX = 10;
  const padY = 14;
  const innerW = W - padX * 2;
  const innerH = H - padY * 2;
  const n = days.length;
  const xs = (i: number) => padX + (innerW * i) / (n - 1);
  const ys = (c: number) => padY + innerH - (innerH * c) / maxCount;

  const pts = days.map((d, i) => `${xs(i)},${ys(d.count)}`).join(" ");
  const areaPts = `${padX},${padY + innerH} ${pts} ${padX + innerW},${padY + innerH}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block" style={{ width: "100%", height: "auto" }} aria-label="Mistakes per day">
      <defs>
        <linearGradient id="mc-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--sky)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--sky)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* baseline */}
      <line x1={padX} y1={padY + innerH} x2={padX + innerW} y2={padY + innerH} stroke="var(--border)" strokeWidth="1" />

      {/* area + line */}
      <polygon points={areaPts} fill="url(#mc-fill)" />
      <polyline
        points={pts}
        fill="none"
        stroke="var(--sky-deep)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* dots + day labels */}
      {days.map((d, i) => (
        <g key={i}>
          <circle cx={xs(i)} cy={ys(d.count)} r={d.count > 0 ? 4 : 2.5} fill="var(--sky-deep)" />
          <text
            x={xs(i)}
            y={H - 1}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill="var(--muted-foreground)"
          >
            {d.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
