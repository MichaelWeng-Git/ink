"use client";

import { useEffect, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import InkSplash from "@/components/InkSplash";
import { computeAchievements, type Achievement } from "@/lib/achievements";
import { read, useProgress } from "@/lib/progress";
import { readPlacement } from "@/lib/placement";
import { pickKaomoji } from "@/lib/kaomoji";

const SEEN_KEY = "ink.achievements.seen.v1";

const TINT_COLORS: Record<
  Achievement["tint"],
  { solid: string; soft: string; ink: string }
> = {
  cinnabar: { solid: "var(--cinnabar)", soft: "var(--cinnabar-soft)", ink: "var(--cinnabar-deep)" },
  jade:     { solid: "var(--jade)",     soft: "var(--jade-soft)",     ink: "var(--jade-deep)" },
  sky:      { solid: "var(--sky)",      soft: "var(--sky-soft)",      ink: "var(--sky-deep)" },
  plum:     { solid: "var(--plum)",     soft: "var(--plum-soft)",     ink: "var(--plum-deep)" },
  apricot:  { solid: "var(--apricot)",  soft: "var(--apricot-soft)",  ink: "var(--apricot-deep)" },
  rose:     { solid: "var(--rose)",     soft: "var(--rose-soft)",     ink: "var(--rose-deep)" },
  ocean:    { solid: "var(--ocean)",    soft: "var(--ocean-soft)",    ink: "var(--ocean-deep)" },
  forest:   { solid: "var(--forest)",   soft: "var(--forest-soft)",   ink: "var(--forest-deep)" },
  bronze:   { solid: "var(--bronze)",   soft: "var(--bronze-soft)",   ink: "var(--bronze-deep)" },
};

function readSeen(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(arr);
  } catch {
    return new Set();
  }
}

function writeSeen(seen: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(seen)));
  } catch {}
}

/**
 * Global celebration manager. Watches progress + placement, derives current
 * achievement set, and fires a centered InkSplash overlay whenever a new
 * achievement crosses from locked → unlocked for the first time.
 *
 * Mounted once at the root layout, runs on every page.
 *
 * First load is silent: the existing unlocked achievements seed the "seen"
 * set so we don't spam the user with a stack of overlays on first visit.
 */
export default function CelebrationOverlay() {
  const [queue, setQueue] = useState<Achievement[]>([]);
  const [active, setActive] = useState<Achievement | null>(null);
  const [primed, setPrimed] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  // `quietUntil` is set whenever `ink:silent-prime` fires (cloud sync
  // just landed). For ~1.5s after, achievements that newly appear are
  // silently added to "seen" instead of being enqueued for celebration.
  // This kills the "HSK 6 unlocked!" pink flash right after sign-in.
  const [quietUntil, setQuietUntil] = useState(0);

  // Recompute achievements whenever progress changes.
  const achievements = useProgress(() => {
    const p = read();
    const unlocked =
      typeof window !== "undefined" ? readPlacement().unlocked : 1;
    return computeAchievements(p, unlocked);
  });

  // First-mount: seed the "seen" set with everything currently unlocked so we
  // don't flash a stack of overlays for things you already had.
  useEffect(() => {
    const seen = readSeen();
    let dirty = false;
    for (const a of achievements) {
      if (a.unlocked && !seen.has(a.id)) {
        seen.add(a.id);
        dirty = true;
      }
    }
    if (dirty) writeSeen(seen);
    setPrimed(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentional: only run once on mount

  // Listen for `ink:silent-prime` — fired by pullAndMerge after cloud
  // sync. Opens a quiet window during which newly-appearing
  // achievements get marked seen but not celebrated. Have to use a
  // time window (not "do it once then close") because the placement
  // store updates async — the achievement set may not reflect the
  // cloud values for a tick or two after silent-prime fires.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPrime = () => setQuietUntil(Date.now() + 1500);
    window.addEventListener("ink:silent-prime", onPrime);
    return () => window.removeEventListener("ink:silent-prime", onPrime);
  }, []);

  // After priming: detect newly-unlocked achievements and enqueue
  // them — UNLESS we're in a quiet window (just-pulled cloud data),
  // in which case mark seen but don't celebrate.
  useEffect(() => {
    if (!primed) return;
    const seen = readSeen();
    const fresh: Achievement[] = [];
    for (const a of achievements) {
      if (a.unlocked && !seen.has(a.id)) {
        fresh.push(a);
        seen.add(a.id);
      }
    }
    if (fresh.length > 0) {
      writeSeen(seen);
      const isQuiet = Date.now() < quietUntil;
      if (!isQuiet) {
        setQueue((q) => [...q, ...fresh]);
      }
    }
  }, [achievements, primed, quietUntil]);

  // Dev preview: visit any page with `?previewCelebration=<id>` to force the
  // overlay for that achievement. Useful for screenshots and QA. Honored on
  // mount only; reload to retrigger.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("previewCelebration");
    if (!id) return;
    const a = computeAchievements(read(), readPlacement().unlocked).find(
      (a) => a.id === id,
    );
    if (a) {
      setIsPreview(true);
      setActive({ ...a, unlocked: true });
    }
  }, []);

  // Pump the queue: when there's no active and we have queued items, show one.
  useEffect(() => {
    if (active) return;
    if (queue.length === 0) return;
    const [next, ...rest] = queue;
    setActive(next);
    setQueue(rest);
  }, [active, queue]);

  // Auto-dismiss after 3.4s. Skipped in preview mode so screenshots can
  // capture it.
  useEffect(() => {
    if (!active || isPreview) return;
    const t = setTimeout(() => setActive(null), 3400);
    return () => clearTimeout(t);
  }, [active, isPreview]);

  if (!active) return null;

  const tint = TINT_COLORS[active.tint];

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Achievement unlocked"
      className="fixed inset-0 z-[70] grid place-items-center px-6 pointer-events-none fade-in"
    >
      {/* Soft dim — clickable to dismiss */}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setActive(null)}
        className="absolute inset-0 bg-foreground/30 backdrop-blur-sm pointer-events-auto"
      />

      {/* The actual card */}
      <div
        className="card-float relative rounded-3xl px-7 py-8 sm:px-9 sm:py-10 text-center max-w-sm w-full pointer-events-auto pop overflow-hidden"
        style={{
          background: tint.soft,
        }}
      >
        {/* Background ink splash */}
        <InkSplash />

        {/* Buddy */}
        <div className="relative mx-auto mb-4 inline-block">
          <InkBuddy size={88} mood="happy" tint={tint.solid} />
        </div>

        <div
          className="text-[10px] uppercase tracking-[0.28em] font-bold mb-2"
          style={{ color: tint.ink }}
        >
          Unlocked
        </div>
        <div
          className="font-mono text-base mb-3 select-none"
          style={{ color: tint.ink, opacity: 0.9 }}
          aria-hidden
        >
          {pickKaomoji("celebrate", active.id)}
        </div>

        {/* Big medal */}
        <div
          className="mx-auto mb-3 grid place-items-center rounded-3xl"
          style={{
            width: 88,
            height: 88,
            background: tint.solid,
            color: "white",
            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.3), 0 12px 28px -10px ${tint.solid}`,
          }}
        >
          <span
            className="font-hanzi leading-none"
            style={{
              fontSize: active.hanzi.length > 1 ? 22 : 38,
              fontWeight: 700,
            }}
          >
            {active.hanzi}
          </span>
        </div>

        <h3 className="text-2xl font-extrabold tracking-tight leading-tight mb-1">
          {active.label}
        </h3>
        <div
          className="font-hanzi text-base mb-3"
          style={{ color: tint.ink, fontWeight: 600 }}
        >
          {active.zh}
        </div>

        <button
          type="button"
          onClick={() => setActive(null)}
          className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground font-bold"
        >
          Tap to dismiss
        </button>
      </div>
    </div>
  );
}
