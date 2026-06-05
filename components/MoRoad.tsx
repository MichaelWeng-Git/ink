"use client";

import { useEffect, useRef, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import { knownCount } from "@/lib/progress";
import {
  MILESTONES,
  TOTAL_GOAL,
  positionOf,
  type Milestone,
} from "@/lib/road";

export default function MoRoad() {
  const [mounted, setMounted] = useState(false);
  const [known, setKnown] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const currentNodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    setKnown(knownCount());
    const onProgress = () => setKnown(knownCount());
    window.addEventListener("ink:progress", onProgress);
    window.addEventListener("storage", onProgress);
    return () => {
      window.removeEventListener("ink:progress", onProgress);
      window.removeEventListener("storage", onProgress);
    };
  }, []);

  // Auto-scroll current node into view (slightly left of center so user sees ahead)
  useEffect(() => {
    if (!mounted) return;
    const node = currentNodeRef.current;
    const scroller = scrollerRef.current;
    if (!node || !scroller) return;
    const offset =
      node.offsetLeft - scroller.clientWidth / 2 + node.clientWidth / 2 - 100;
    scroller.scrollTo({ left: Math.max(0, offset), behavior: "smooth" });
  }, [mounted, known]);

  if (!mounted) {
    return <div className="rounded-3xl border border-border h-72 mb-8 bg-surface" />;
  }

  const pos = positionOf(known);
  const lastPassed = pos.passed[pos.passed.length - 1];
  const headline =
    pos.hskGraduated > 0
      ? `You graduated HSK ${pos.hskGraduated}.`
      : pos.passed.length > 1
        ? lastPassed.label
        : "Just getting started.";
  const subline = pos.next
    ? `Next: ${pos.next.label} · ${pos.toNext} 词 to go.`
    : "You've reached the end of the road. Astonishing.";

  return (
    <section className="rounded-3xl border border-border overflow-hidden mb-8 bg-surface">
      {/* Header */}
      <div className="px-6 sm:px-8 pt-6 pb-4 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">
            Your road
          </div>
          <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight leading-tight">
            You&apos;re on <span className="text-cinnabar-deep">词 {known}</span>.
            <br className="hidden sm:block" />
            <span className="text-foreground/80"> {headline}</span>
          </h2>
        </div>
        <div className="text-right">
          <div className="text-3xl sm:text-4xl font-extrabold tabular-nums leading-none">
            {known}
            <span className="text-base text-muted-foreground font-semibold ml-1">
              / {TOTAL_GOAL.toLocaleString()}
            </span>
          </div>
          <div className="text-xs text-muted-foreground mt-1.5">{subline}</div>
        </div>
      </div>

      {/* Road */}
      <div
        ref={scrollerRef}
        className="relative overflow-x-auto overflow-y-hidden pb-7"
        style={{
          background:
            "linear-gradient(180deg, var(--cinnabar-soft) 0%, transparent 60%)",
        }}
      >
        <div className="relative flex items-center pt-24 px-12" style={{ minWidth: "fit-content" }}>
          {/* dashed baseline */}
          <div
            className="absolute left-0 right-0 top-1/2 -translate-y-[2px] h-[3px]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, var(--border) 0 12px, transparent 12px 20px)",
              top: "calc(50% + 8px)",
            }}
            aria-hidden
          />

          {MILESTONES.map((m, i) => {
            const isPast = known >= m.count;
            const isCurrent = lastPassed && m.count === lastPassed.count;
            return (
              <Node
                key={m.count}
                m={m}
                isPast={isPast}
                isCurrent={isCurrent}
                isFirst={i === 0}
                known={known}
                refForward={isCurrent ? currentNodeRef : undefined}
              />
            );
          })}

          {/* "next" target end marker — small marker after last visible to invite scrolling */}
          <div className="flex-shrink-0 w-12" />
        </div>
      </div>
    </section>
  );
}

function Node({
  m,
  isPast,
  isCurrent,
  isFirst,
  known,
  refForward,
}: {
  m: Milestone;
  isPast: boolean;
  isCurrent: boolean;
  isFirst: boolean;
  known: number;
  refForward?: React.Ref<HTMLDivElement>;
}) {
  // Connector segment from prev → this. Past-to-past = solid honey.
  // (handled visually via dashed baseline + solid segments below)
  const sealCls = isCurrent
    ? "w-[88px] h-[88px] rounded-2xl bg-surface border-[3px] border-cinnabar text-cinnabar-deep text-[36px] shadow-[0_6px_0_var(--cinnabar-deep)]"
    : isPast
      ? "w-[60px] h-[60px] rounded-xl bg-cinnabar text-white text-[24px] shadow-[0_4px_0_var(--cinnabar-deep)]"
      : "w-[60px] h-[60px] rounded-xl bg-background border-2 border-dashed border-border text-muted-foreground text-[22px]";

  return (
    <div
      ref={refForward}
      className={`relative flex flex-col items-center gap-2 flex-shrink-0 ${
        isCurrent ? "w-[200px]" : "w-[150px]"
      }`}
    >
      {/* Solid honey line segment behind past nodes (drawn after-the-fact via pseudo) */}
      {!isFirst && isPast && (
        <div
          className="absolute right-1/2 h-[3px]"
          style={{
            background: "var(--cinnabar)",
            top: "calc(50% + 8px)",
            transform: "translateY(-2px)",
            left: "-50%",
            width: "100%",
            zIndex: 0,
          }}
          aria-hidden
        />
      )}

      {/* Buddy on top of current node */}
      {isCurrent && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20">
          <InkBuddy size={56} mood="happy" tint="var(--sky)" />
        </div>
      )}

      <div
        className={`relative z-10 grid place-items-center font-hanzi font-bold transition-transform ${sealCls} ${
          isCurrent ? "mt-6" : ""
        }`}
        style={{ fontWeight: 700 }}
      >
        {m.seal}
      </div>

      <div className="text-center px-1">
        <div
          className={`text-[10px] uppercase tracking-[0.16em] font-bold mb-0.5 ${
            isCurrent
              ? "text-cinnabar-deep"
              : isPast
                ? "text-cinnabar-deep"
                : "text-muted-foreground"
          }`}
        >
          {m.count.toLocaleString()} 词
          {isCurrent && (
            <span className="ml-1.5 text-foreground/60 normal-case tracking-normal">
              · you
            </span>
          )}
        </div>
        <div
          className={`text-[12px] font-bold leading-snug ${
            isCurrent || isPast ? "text-foreground" : "text-muted-foreground"
          }`}
        >
          {m.label}
        </div>
        {!isPast && (
          <div className="text-[10px] text-muted-foreground/80 leading-snug mt-0.5">
            {m.reward}
          </div>
        )}
        {isCurrent && (() => {
          // distance to next
          const next = MILESTONES.find((mm) => mm.count > known);
          if (!next) return null;
          return (
            <div className="text-[10px] text-cinnabar-deep mt-0.5 font-semibold">
              {next.count - known} 词到 {next.label}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
