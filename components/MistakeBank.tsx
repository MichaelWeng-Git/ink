"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  mistakeList,
  rateWord,
  useProgress,
  RECOVERY_TARGET,
} from "@/lib/progress";
import { findWord } from "@/lib/all-words";
import type { Word } from "@/lib/curriculum";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { speak } from "@/lib/speak";
import { Volume2 } from "lucide-react";
import EmptyHanzi from "@/components/EmptyHanzi";
import BackButton from "@/components/ui/BackButton";

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="text-lg tracking-wide">
      {parts.map((p, i) => (
        <span
          key={i}
          style={{ color: toneColor(p.tone) }}
          className="font-medium"
        >
          {p.syllable}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

type Mode = "list" | "study";

export default function MistakeBank() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const tick = useProgress((p) => Object.keys(p.mistakes ?? {}).join("|"));

  const [mode, setMode] = useState<Mode>("list");

  // Deep-link auto-study: visiting `/mistakes?go=study` skips the
  // list and drops straight into the review flow. Used by the
  // Practice hero so users coming from "Fix N mistakes" don't have
  // to tap a second time. Only fires once on mount to avoid
  // re-triggering after the user manually exits study mode.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("go") === "study") {
        setMode("study");
      }
    } catch {}
  }, []);

  const entries = useMemo(() => {
    if (!mounted) return [];
    return mistakeList()
      .map((m) => ({ ...m, word: findWord(m.hanzi) }))
      .filter((e): e is typeof e & { word: Word } => Boolean(e.word));
  }, [mounted, tick]);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-[60vh]" />;
  }

  if (entries.length === 0) {
    // User: "#11 Empty state 配水墨字装饰" — empty page should LOOK
    // intentional, not 404-ish. Big washed-out 净 hanzi behind the
    // copy reinforces brand + makes "empty" feel like a reward
    // ("everything's clean, nothing's missed").
    return (
      <div className="fade-up relative min-h-[60vh] flex flex-col">
        <div className="mb-4">
          <BackButton fallbackHref="/practice" label="Back" variant="pill" />
        </div>
        <div className="relative flex-1 flex flex-col items-center justify-center text-center px-4">
          <EmptyHanzi char="净" size={280} />
          <div className="relative z-10 max-w-sm">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
              All clean.
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed mb-5">
              Missed words land here automatically. Get one right {RECOVERY_TARGET}
              {" "}times in a row and it graduates.
            </p>
            <Link
              href="/today"
              className="text-sm font-bold text-foreground hover:text-cinnabar-deep underline underline-offset-4 decoration-2"
            >
              Back to lessons →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "study") {
    return (
      <MistakeStudy
        words={entries.map((e) => e.word)}
        onExit={() => setMode("list")}
      />
    );
  }

  // Clean list view. Stripped in this pass:
  //   - bilingual cinnabar eyebrow "Mistake bank"
  //   - mid-page paragraph re-explaining what the page is
  //   - 3-stat row (累计错/最难/快毕业) — clutter that doesn't change behavior
  //   - colored hanzi tiles per row (border + paper bg only now)
  //   - bilingual "开始复习 · Study now" → just "Study"
  //   - paper-night ink color throughout for hanzi (no cinnabar tints)
  return (
    <div className="fade-up">
      <div className="mb-4">
        <BackButton fallbackHref="/practice" label="Back" variant="pill" />
      </div>
      <div className="flex items-baseline justify-between gap-4 mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Mistakes
          <span className="text-muted-foreground font-bold ml-2 text-2xl sm:text-3xl tabular-nums">
            {entries.length}
          </span>
        </h1>
        <button
          type="button"
          onClick={() => setMode("study")}
          className="shrink-0 inline-flex items-center justify-center h-10 px-5 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 transition-[filter]"
        >
          Study →
        </button>
      </div>

      <ul className="space-y-2">
        {entries.map((e) => {
          const w = e.word;
          const recoveriesLeft = RECOVERY_TARGET - e.recoveries;
          return (
            <li
              key={e.hanzi}
              className="rounded-2xl bg-surface p-3 flex items-center gap-3"
              style={{ border: "1px solid var(--border)" }}
            >
              {/* Multi-character words (倘若, 铸就 etc.) overflow a
                  fixed 48×48 tile — user screenshot showed the hanzi
                  stacked vertically inside the box, ugly. Drop the
                  fixed tile, let the hanzi flow inline with auto-
                  width and whitespace-nowrap so 2-3 char words
                  display side by side. */}
              <div
                className="font-hanzi text-3xl shrink-0 leading-none whitespace-nowrap"
                style={{
                  fontWeight: 500,
                  color: "var(--foreground)",
                  minWidth: 48,
                }}
              >
                {w.hanzi}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 mb-0.5">
                  <TonedPinyin pinyin={w.pinyin} />
                  <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                    {recoveriesLeft} to go
                  </span>
                </div>
                <div className="text-sm text-muted-foreground truncate">
                  {w.english}
                </div>
              </div>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  speak(w.hanzi);
                }}
                aria-label="Listen"
                className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors shrink-0"
              >
                <Volume2 className="w-4 h-4" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MistakeStudy({
  words,
  onExit,
}: {
  words: Word[];
  onExit: () => void;
}) {
  const [queue] = useState<Word[]>(() => words.slice());
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [resolved, setResolved] = useState(0);

  const current = queue[i];

  const advance = (rating: "again" | "good") => {
    if (!current) return;
    rateWord(current.hanzi, rating);
    if (rating === "good") setResolved((r) => r + 1);
    setRevealed(false);
    setI((n) => n + 1);
  };

  if (!current) {
    return (
      <div className="rounded-3xl border-2 border-foreground bg-surface p-10 text-center fade-up">
        <div className="font-hanzi text-5xl mb-4 text-jade-deep">完</div>
        <h2 className="text-2xl font-extrabold mb-2 tracking-tight">
          这一轮搞定了。
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          {resolved} / {queue.length} 答对。再连对一次就毕业。
        </p>
        <div className="flex gap-2 justify-center flex-wrap">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center justify-center h-10 px-5 rounded-full border-2 border-border text-sm font-semibold hover:bg-muted transition-colors"
          >
            返回错题本
          </button>
        </div>
      </div>
    );
  }

  const progress = (i / queue.length) * 100;

  return (
    <div>
      <div className="flex items-center gap-4 mb-5">
        <button
          type="button"
          onClick={onExit}
          aria-label="Quit"
          className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors text-xl"
        >
          ✕
        </button>
        <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-cinnabar transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {i} / {queue.length}
        </span>
      </div>

      <div className="rounded-3xl border-2 border-border bg-surface">
        <div
          onClick={() => setRevealed((r) => !r)}
          className="cursor-pointer select-none px-8 py-12 sm:px-12 sm:py-16 text-center fade-up"
          key={i}
        >
          <div
            className="font-hanzi leading-none mb-8 text-foreground"
            style={{
              fontSize:
                current.hanzi.length > 2
                  ? "clamp(56px, 9vw, 88px)"
                  : "clamp(72px, 12vw, 120px)",
              fontWeight: 500,
            }}
          >
            {current.hanzi}
          </div>

          <div
            className={`transition-opacity duration-300 ${
              revealed ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="mb-2">
              <TonedPinyin pinyin={current.pinyin} />
            </div>
            <div className="text-foreground/80 text-base">
              {current.english}
            </div>
          </div>

          {!revealed && (
            <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mt-3">
              Tap to reveal
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex justify-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            speak(current.hanzi);
          }}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-full border-2 border-border text-sm font-semibold hover:bg-muted transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden />
          Listen
        </button>
      </div>

      {revealed && (
        <div className="mt-5 fade-in">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2 text-center">
            还记得吗？ · How did that feel?
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => advance("again")}
              className="h-12 rounded-full border-2 border-cinnabar text-cinnabar-deep text-sm font-bold hover:bg-cinnabar-soft/40 transition-colors"
            >
              又忘了
            </button>
            <button
              type="button"
              onClick={() => advance("good")}
              className="h-12 rounded-full bg-jade text-white text-sm font-bold hover:brightness-110 transition-all"
              style={{ boxShadow: "0 6px 12px -4px var(--jade-deep)" }}
            >
              记住了
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
