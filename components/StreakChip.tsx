"use client";

import { useEffect, useRef, useState } from "react";
import { useStreakState } from "@/lib/streak";
import StreakCalendar from "@/components/StreakCalendar";

/**
 * Streak chip — small pill in the top bar with a hand-drawn flame +
 * the current consecutive-day count. User asked specifically: "make
 * the fire not use the emoji". This is a custom SVG flame that
 * matches the brand palette (honey for the live flame, muted gray
 * when streak is 0).
 */

/**
 * 600ms count-up — animates the digit from the old value to the new
 * one with an ease-out curve. Makes a streak increment feel earned
 * instead of just snapping to the next number.
 */
function useCountUp(target: number, durationMs = 600): number {
  const [val, setVal] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    const start = Date.now();
    const id = window.setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(from + (target - from) * eased));
      if (t >= 1) {
        window.clearInterval(id);
        fromRef.current = target;
        setVal(target);
      }
    }, 33);
    return () => window.clearInterval(id);
  }, [target, durationMs]);
  return val;
}

export default function StreakChip() {
  const { count, litToday, broken } = useStreakState();
  const display = useCountUp(count);
  // Tap → month calendar overlay (which days practised, which days a
  // freeze saved). The chip was previously a passive <span>; turning
  // it into a real button gives the streak a "place to live".
  const [calOpen, setCalOpen] = useState(false);
  // Three visual states (per user spec):
  //   1. Today's already checked in → COLOURED chip, full count.
  //   2. Chain alive but today not yet checked in → GREY chip, still
  //      shows yesterday's count so the user knows what they're about
  //      to extend (vs. dropping to 0 and looking like the streak died).
  //   3. Truly broken (last logged 2+ days ago) → GREY chip, 0.
  const lit = litToday && !broken;

  return (
    <>
      <button
        type="button"
        onClick={() => setCalOpen(true)}
        aria-label={
          broken
            ? "No streak yet — open calendar"
            : litToday
              ? `${count}-day streak, today secured — open calendar`
              : `${count}-day streak, today not yet — open calendar`
        }
        title={
          broken
            ? "Start a streak — finish any lesson today"
            : litToday
              ? `${count}-day streak — keep it going`
              : `${count}-day streak — finish a lesson today to extend it`
        }
        className="press inline-flex items-center gap-1 h-9 px-2.5 rounded-full transition-colors"
        style={{
          background: lit ? "var(--cinnabar-soft)" : "var(--muted)",
          color: lit ? "var(--cinnabar-deep)" : "var(--muted-foreground)",
          border: "none",
          cursor: "pointer",
        }}
      >
        <Flame lit={lit} />
        <span className="text-[13px] font-extrabold tabular-nums leading-none">
          {display}
        </span>
      </button>
      {calOpen && <StreakCalendar onClose={() => setCalOpen(false)} />}
    </>
  );
}

/**
 * Flame icon — fully custom SVG, no emoji. Inner highlight + outer
 * silhouette in two shades of the brand honey color when lit. When
 * not lit, falls back to a muted gray version that's clearly "off".
 *
 * 16×20 viewBox so the flame is slightly taller than wide (more
 * natural fire shape than a square one).
 */
function Flame({ lit }: { lit: boolean }) {
  const outer = lit ? "var(--cinnabar)" : "var(--muted-foreground)";
  const inner = lit ? "var(--apricot)" : "var(--muted-foreground)";
  return (
    <svg
      width="14"
      height="18"
      viewBox="0 0 16 20"
      aria-hidden
      style={{
        animation: lit ? "flame-flicker 1.6s ease-in-out infinite" : "none",
        transformOrigin: "50% 90%",
      }}
    >
      {/* Outer flame silhouette — classic teardrop with a curl on
          top, dipping into the middle (the "burn tip"). */}
      <path
        d="
          M 8 0
          C 9.5 3.4, 12 5, 13 8.2
          C 14 11.4, 13 15.4, 9.6 17.4
          C 7 19, 4 18.4, 2.3 16
          C 0.8 13.8, 1.6 10.6, 3.6 8.4
          C 5.4 6.4, 6 4, 6.4 1.6
          C 6.6 0.7, 7.4 0, 8 0
          Z
        "
        fill={outer}
      />
      {/* Inner brighter heart — slightly offset, suggests heat */}
      <path
        d="
          M 8.4 6
          C 9.4 8, 11 9.4, 11 12
          C 11 14.4, 9.2 16.4, 7.4 16
          C 5.6 15.6, 4.6 13.8, 5.2 11.6
          C 5.8 9.4, 7.4 8.2, 8.4 6
          Z
        "
        fill={inner}
        opacity={lit ? 0.9 : 0.4}
      />
      <style jsx>{`
        @keyframes flame-flicker {
          0%, 100% { transform: scaleY(1) scaleX(1); }
          25% { transform: scaleY(1.06) scaleX(0.96); }
          60% { transform: scaleY(0.97) scaleX(1.03); }
        }
      `}</style>
    </svg>
  );
}
