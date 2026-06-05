"use client";

import { useEffect, useState } from "react";
import { speak } from "@/lib/speak";
import {
  nextItem,
  recordAttempt,
  snapshot,
  type DrillItem,
  type Tone,
} from "@/lib/tone-drill";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

const SET_SIZE = 5;

const TONE_LABELS: Record<Tone, { mark: string; name: string; color: string }> = {
  1: { mark: "ˉ", name: "flat", color: "var(--tone-1)" },
  2: { mark: "ˊ", name: "rising", color: "var(--tone-2)" },
  3: { mark: "ˇ", name: "dipping", color: "var(--tone-3)" },
  4: { mark: "ˋ", name: "falling", color: "var(--tone-4)" },
};

export default function ToneDrill() {
  const [item, setItem] = useState<DrillItem | null>(null);
  const [picked, setPicked] = useState<Tone | null>(null);
  const [setIndex, setSetIndex] = useState(0); // 0..SET_SIZE
  const [setCorrect, setSetCorrect] = useState(0);
  const [stats, setStats] = useState(snapshot());
  const [done, setDone] = useState(false);

  // Start a new item
  function loadNext() {
    const it = nextItem();
    setItem(it);
    setPicked(null);
    // Auto-play after a tick so the audio is ready
    setTimeout(() => speak(it.audioText), 200);
  }

  useEffect(() => {
    setStats(snapshot());
    loadNext();
  }, []);

  function pick(t: Tone) {
    if (!item || picked !== null) return;
    setPicked(t);
    const correct = t === item.tone;
    recordAttempt(correct);
    setStats(snapshot());
    if (correct) setSetCorrect((c) => c + 1);
  }

  function next() {
    const newIdx = setIndex + 1;
    if (newIdx >= SET_SIZE) {
      setDone(true);
      return;
    }
    setSetIndex(newIdx);
    loadNext();
  }

  function restart() {
    setSetIndex(0);
    setSetCorrect(0);
    setDone(false);
    loadNext();
  }

  if (!item) {
    return (
      <div
        className="rounded-3xl bg-surface p-8 text-center text-sm text-muted-foreground"
        style={{ border: "1px solid var(--border)" }}
      >
        Loading…
      </div>
    );
  }

  if (done) {
    return (
      <div
        className="rounded-3xl bg-surface p-8 text-center"
        style={{ border: "1px solid var(--border)" }}
      >
        <h3 className="text-2xl font-extrabold tracking-tight mb-2">
          {setCorrect} / {SET_SIZE} right
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          Last {stats.rollingN}: {Math.round(stats.rollingAcc * 100)}% accuracy
        </p>
        <button
          type="button"
          onClick={restart}
          className="press inline-flex items-center justify-center h-11 px-6 rounded-full text-white text-sm font-extrabold"
          style={{
            background: "var(--cinnabar)",
            boxShadow: "0 4px 0 var(--cinnabar-deep)",
          }}
        >
          One more set →
        </button>
      </div>
    );
  }

  const isAnswered = picked !== null;
  const isCorrect = picked === item.tone;

  return (
    <div
      className="rounded-3xl bg-surface p-6 sm:p-8"
      style={{ border: "1px solid var(--border)" }}
    >
      {/* De-verbose'd: was "Tone training · 1 of 5" (the user already
          knows they're on the tone-training page — the URL says
          /pinyin and the H1 says "Pinyin"). Now just the bare counter
          like a song progress bar. Accuracy badge dropped — rolling
          stats are a power-user feature, not lobby furniture. */}
      <div className="flex items-center justify-end mb-4">
        <div className="text-[11px] tabular-nums text-muted-foreground">
          {setIndex + 1} / {SET_SIZE}
        </div>
      </div>

      <div className="flex justify-center mb-6">
        <button
          onClick={() => speak(item.audioText)}
          className="grid place-items-center w-24 h-24 rounded-full bg-cinnabar text-white shadow-[0_4px_0_var(--cinnabar-deep)] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_var(--cinnabar-deep)] transition-all"
          aria-label="Replay"
        >
          <Volume2 className="w-8 h-8" aria-hidden />
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-4">
        {([1, 2, 3, 4] as Tone[]).map((t) => {
          const isPicked = picked === t;
          const isAnswer = item.tone === t;
          let style = "bg-surface border-border hover:bg-muted";
          if (isAnswered) {
            if (isAnswer) style = "bg-jade-soft border-jade text-jade-deep";
            else if (isPicked)
              style = "bg-cinnabar-soft border-cinnabar text-cinnabar opacity-70";
            else style = "bg-surface border-border opacity-40";
          }
          return (
            <button
              key={t}
              onClick={() => pick(t)}
              disabled={isAnswered}
              className={cn(
                "rounded-2xl border-2 p-4 flex flex-col items-center gap-1 transition-all disabled:cursor-default",
                style,
              )}
            >
              {/* Just the colored digit. The FLAT/RISING/DIPPING/FALLING
                  label was decorative — the digit + tone mark is the
                  canonical way Mandarin tones are notated, anyone past
                  hour one knows what 1/2/3/4 mean. Stripping it lets
                  the digit breathe at proper size. */}
              <span
                className="text-3xl font-extrabold leading-none"
                style={{
                  color: isAnswered && (isAnswer || isPicked) ? undefined : TONE_LABELS[t].color,
                }}
              >
                {t}
              </span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="mt-4 flex items-center justify-between fade-in">
          <div className="text-sm">
            {isCorrect ? (
              <span className="text-jade-deep font-medium">Correct.</span>
            ) : (
              <span className="text-foreground/70">
                Heard:{" "}
                <span className="font-hanzi font-bold">{item.display}</span>{" "}
                <span className="text-muted-foreground">
                  ({item.syllable}, tone {item.tone})
                </span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={next}
            className="press inline-flex items-center justify-center h-10 px-5 rounded-full text-white text-sm font-extrabold"
            style={{
              background: "var(--cinnabar)",
              boxShadow: "0 4px 0 var(--cinnabar-deep)",
            }}
          >
            {setIndex + 1 >= SET_SIZE ? "Finish" : "Next →"}
          </button>
        </div>
      )}
    </div>
  );
}
