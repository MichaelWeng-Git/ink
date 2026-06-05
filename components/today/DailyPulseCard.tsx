"use client";

import { useEffect, useRef, useState } from "react";
import { hapticTap } from "@/lib/haptic";
import { speak } from "@/lib/speak";

/**
 * Daily Pulse — one fresh Chinese sentence per day, fetched from
 * /api/daily-pulse and cached in localStorage for 24h. Renders as a
 * single card slotted into the existing TodayFeed (no new layout, no
 * new visual language — same rounded surface + same border + same
 * spacing as every other feed card).
 *
 * Tap to expand: shows pinyin + English + a 🔊 button that plays the
 * sentence via the project's existing speak() helper. Re-tap to
 * collapse.
 *
 * Why a card, not a hero: per the IA discipline we settled on —
 * additive only, no new heroes, no layout rewrites. This card sits
 * inside the existing feed list, exactly like the Daily Challenge or
 * the Continue Lesson cards.
 */

type Pulse = {
  hanzi: string;
  pinyin: string;
  en: string;
  topic: string;
};

const CACHE_KEY = "ink.daily-pulse.v1";

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function readCache(level: number): Pulse | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { date: string; level: number; pulse: Pulse };
    if (parsed.date === todayKey() && parsed.level === level) return parsed.pulse;
    return null;
  } catch {
    return null;
  }
}

function writeCache(level: number, pulse: Pulse): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ date: todayKey(), level, pulse }),
    );
  } catch {}
}

export default function DailyPulseCard({ level }: { level: number }) {
  const [pulse, setPulse] = useState<Pulse | null>(() => readCache(level));
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(!pulse);
  const fetched = useRef(false);

  // Fetch once on mount if not cached. Strict-mode-safe via fetched ref.
  useEffect(() => {
    if (pulse || fetched.current) return;
    fetched.current = true;
    setLoading(true);
    fetch(`/api/daily-pulse?level=${level}&date=${todayKey()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Pulse | null) => {
        if (!data) return;
        setPulse(data);
        writeCache(level, data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [level, pulse]);

  // Render a quiet skeleton while the first-ever fetch runs. After the
  // user has visited once today, the cached pulse paints instantly.
  if (loading && !pulse) {
    return (
      <div
        className="rounded-2xl bg-surface px-4 py-3.5"
        style={{ border: "1px solid var(--border)", boxShadow: "0 4px 6px -2px var(--border)" }}
      >
        <div className="h-3 w-12 rounded bg-muted mb-2" />
        <div className="h-5 w-5/6 rounded bg-muted" />
      </div>
    );
  }
  if (!pulse) return null;

  const toggle = () => {
    hapticTap();
    setOpen((v) => !v);
  };
  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    hapticTap();
    speak(pulse.hanzi);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="press w-full text-left rounded-2xl bg-surface transition-shadow"
      style={{
        border: "1px solid var(--border)",
        boxShadow: "0 4px 6px -2px var(--border)",
      }}
      aria-expanded={open}
    >
      <div className="flex items-start gap-3 px-4 py-3.5">
        {/* Cinnabar 日 chip — same icon-tile pattern other feed cards use */}
        <div
          aria-hidden
          className="grid place-items-center w-11 h-11 rounded-xl font-hanzi text-xl shrink-0"
          style={{
            background: "var(--cinnabar)",
            color: "white",
            fontWeight: 700,
            boxShadow: "0 4px 6px -2px var(--cinnabar-deep)",
          }}
        >
          日
        </div>

        <div className="min-w-0 flex-1">
          <div
            className="text-[10px] uppercase tracking-[0.32em] font-extrabold mb-0.5"
            style={{ color: "var(--cinnabar-deep)" }}
          >
            Today's sentence
          </div>
          <div
            className="font-hanzi text-[17px] leading-snug"
            style={{ fontWeight: 600, color: "var(--foreground)" }}
          >
            {pulse.hanzi}
          </div>
        </div>

        {/* Speaker — fires TTS without expanding the card */}
        <button
          type="button"
          onClick={playAudio}
          aria-label="Play audio"
          className="press grid place-items-center w-9 h-9 rounded-full shrink-0"
          style={{
            background: "color-mix(in oklab, var(--cinnabar) 12%, transparent)",
            color: "var(--cinnabar-deep)",
          }}
        >
          🔊
        </button>
      </div>

      {open && (
        <div
          className="px-4 pb-3.5 fade-in"
          style={{ borderTop: "1px dashed var(--border)", paddingTop: 10 }}
        >
          <div
            className="text-[12px] font-medium tabular-nums leading-snug mb-1"
            style={{ color: "var(--foreground)", opacity: 0.72 }}
          >
            {pulse.pinyin}
          </div>
          <div
            className="text-[13px] italic leading-snug"
            style={{ color: "var(--foreground)", opacity: 0.78 }}
          >
            {pulse.en}
          </div>
        </div>
      )}
    </button>
  );
}
