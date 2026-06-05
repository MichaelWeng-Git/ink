"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { pickCharacterForDay, type DailyCharacter } from "@/lib/character-of-day";

type HanziWriterModule = {
  default: {
    create: (
      target: HTMLElement,
      character: string,
      options: Record<string, unknown>,
    ) => HanziWriterInstance;
  };
};
type HanziWriterInstance = {
  animateCharacter: () => void;
  hideCharacter: () => void;
  showCharacter: () => void;
};

function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function speakHanzi(text: string) {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      const { url } = (await res.json()) as { url?: string };
      if (url) {
        await new Audio(url).play();
        return;
      }
    }
  } catch {
    /* fall through */
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  }
}

/**
 * Hero card on /today: one big character of the day, its meaning, an
 * etymology story, and the components it's built from. Stroke animation is
 * available on demand (↻ button) but the default state is a beautiful static
 * glyph — keeps the page calm and avoids any "loading" flashes.
 */
export default function TodayCharacter() {
  const [day, setDay] = useState<string>("");
  const [showingStrokes, setShowingStrokes] = useState(false);
  const [animating, setAnimating] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriterInstance | null>(null);

  useEffect(() => {
    setDay(localDay());
  }, []);

  const daily = useMemo<DailyCharacter | null>(() => {
    if (!day) return null;
    return pickCharacterForDay(day);
  }, [day]);

  // Lazy-load hanzi-writer only when the user asks for stroke animation.
  // Default page state shows the static glyph — fast, reliable, calm.
  const showStrokes = async () => {
    if (!daily || !slotRef.current) return;
    setShowingStrokes(true);
    setAnimating(true);
    if (!writerRef.current) {
      try {
        const mod = (await import("hanzi-writer")) as unknown as HanziWriterModule;
        slotRef.current.innerHTML = "";
        const writer = mod.default.create(slotRef.current, daily.hanzi, {
          width: 240,
          height: 240,
          padding: 12,
          strokeColor: "var(--foreground)",
          radicalColor: "var(--breeze-deep)",
          outlineColor:
            "color-mix(in oklab, var(--foreground) 12%, transparent)",
          showCharacter: false,
          showOutline: true,
          strokeAnimationSpeed: 1.1,
          delayBetweenStrokes: 140,
        });
        writerRef.current = writer;
      } catch {
        setShowingStrokes(false);
        setAnimating(false);
        return;
      }
    }
    writerRef.current?.animateCharacter();
    setTimeout(() => setAnimating(false), 2400);
  };

  if (!daily) {
    return (
      <div className="rounded-3xl border border-foreground/10 bg-surface/40 h-[340px] flex items-center justify-center">
        <div className="font-hanzi text-3xl text-foreground/30 spring">…</div>
      </div>
    );
  }

  const { hanzi, pinyin, english, etymology } = daily;

  return (
    <section
      className="card-float relative rounded-[28px] overflow-hidden"
      style={{
        background: "var(--breeze-soft)",
      }}
    >
      {/* Header — caption + date on the left, big glyph on the right */}
      <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.22em] text-breeze-deep font-bold">
            Today
          </div>
          <div className="text-[9px] uppercase tracking-[0.22em] text-muted-foreground font-semibold mt-0.5">
            {day}
          </div>
        </div>
        <div
          className="relative shrink-0"
          style={{ width: 90, height: 90 }}
        >
          {!showingStrokes && (
            <span
              aria-hidden
              className="font-hanzi absolute inset-0 flex items-center justify-center pointer-events-none select-none"
              style={{
                fontSize: 86,
                lineHeight: 1,
                color: "var(--foreground)",
                fontWeight: 500,
              }}
            >
              {hanzi}
            </span>
          )}
          <div
            ref={slotRef}
            className="absolute inset-0 flex items-center justify-center"
          />
        </div>
      </div>

      {/* Identity + story + components in one tight block */}
      <div className="px-5 pb-3">
        <div className="flex items-baseline gap-2.5 flex-wrap mb-2">
          {pinyin && (
            <span className="text-lg font-semibold text-breeze-deep tabular-nums">
              {pinyin}
            </span>
          )}
          {english && (
            <span className="text-sm text-foreground/70">· {english}</span>
          )}
        </div>

        <p className="text-[13px] text-foreground/80 leading-snug italic mb-2.5">
          “{etymology.story}”
        </p>

        {etymology.components.length > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {etymology.components.map((c, i) => (
              <span
                key={i}
                className="inline-flex items-baseline gap-1 rounded-full px-2 py-0.5"
                style={{
                  background: "color-mix(in oklab, white 75%, var(--breeze-soft))",
                }}
              >
                <span
                  className="font-hanzi text-xs text-foreground leading-none"
                  style={{ fontWeight: 600 }}
                >
                  {c.hanzi}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {c.meaning}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer — actions, on a white tray that lifts off the body */}
      <div
        className="px-5 py-2.5 mt-1 flex items-center gap-2 flex-wrap"
        style={{ background: "var(--surface)" }}
      >
        <button
          type="button"
          onClick={() => void speakHanzi(hanzi)}
          className="glass-pill-filled inline-flex items-center justify-center gap-1 h-8 px-3 rounded-full text-white text-[12px] font-extrabold tracking-tight"
        >
          ▶ Listen
        </button>
        <button
          type="button"
          onClick={showStrokes}
          disabled={animating}
          className="glass-pill inline-flex items-center justify-center gap-1 h-8 px-3 rounded-full text-[12px] font-extrabold tracking-tight"
        >
          {animating ? "Painting…" : "↻ Strokes"}
        </button>
        <Link
          href={`/write/practice?char=${encodeURIComponent(hanzi)}`}
          className="inline-flex items-center justify-center h-8 px-2.5 rounded-full text-[10px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground hover:bg-muted font-bold transition-colors ml-auto"
        >
          Trace ✎
        </Link>
      </div>
    </section>
  );
}
