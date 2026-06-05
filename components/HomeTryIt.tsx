"use client";

import { useState } from "react";
import Link from "next/link";
import { speak } from "@/lib/speak";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import InkBuddy from "@/components/InkBuddy";

type Word = {
  hanzi: string;
  pinyin: string;
  gloss: string;
};

const WORDS: Word[] = [
  { hanzi: "你好", pinyin: "nǐ hǎo", gloss: "hello" },
  { hanzi: "谢谢", pinyin: "xiè xie", gloss: "thank you" },
  { hanzi: "我", pinyin: "wǒ", gloss: "I, me" },
];

export default function HomeTryIt() {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [played, setPlayed] = useState<Record<number, boolean>>({});

  const word = WORDS[i];
  const total = WORDS.length;

  const handlePlay = () => {
    speak(word.hanzi);
    setPlayed((p) => ({ ...p, [i]: true }));
  };

  const handleNext = () => {
    if (i < total - 1) setI(i + 1);
    else setDone(true);
  };

  if (done) {
    return (
      <div className="rounded-3xl bg-surface border border-border p-8 sm:p-10 shadow-[0_24px_48px_-24px_rgba(42,41,66,0.18)] fade-up">
        <div className="text-[11px] uppercase tracking-[0.22em] text-jade-deep font-bold mb-4">
          Done · 完成
        </div>
        <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-3">
          You just learned three characters.
        </h3>
        <p className="text-muted-foreground leading-relaxed mb-7">
          That took two minutes. No account, no streak. Continue at your pace —
          six characters a day is the whole loop.
        </p>

        <div className="flex justify-around gap-3 rounded-2xl bg-background border border-border p-5 mb-7">
          {WORDS.map((w, idx) => (
            <div key={idx} className="text-center">
              <div
                className="font-hanzi text-4xl sm:text-5xl mb-1 leading-none relative inline-block"
                style={{
                  color:
                    idx === 0
                      ? "var(--cinnabar-deep)"
                      : idx === 1
                        ? "var(--jade-deep)"
                        : "var(--sky-deep)",
                  fontWeight: 600,
                }}
              >
                {w.hanzi}
                <span className="absolute -top-1 -right-3 text-xs text-jade font-extrabold">
                  ✓
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground tracking-[0.04em]">
                {w.pinyin} · {w.gloss}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/today"
            className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-jade text-white text-[15px] font-bold btn-3d btn-3d-jade hover:brightness-105 active:scale-[0.97] transition-all"
          >
            Keep going →
          </Link>
          <a
            href="#how"
            className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-background border border-border text-foreground text-[15px] font-semibold hover:bg-muted/60 transition-colors"
          >
            First, tell me how it works
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-surface border border-border p-7 sm:p-9 shadow-[0_24px_48px_-24px_rgba(42,41,66,0.18)] relative fade-up">
      {/* Tiny buddy in the corner — peeks from card edge */}
      <div className="absolute -top-6 -right-3 sm:-top-7 sm:-right-4 pointer-events-none">
        <InkBuddy
          size={56}
          mood={played[i] ? "happy" : "idle"}
          tint="var(--sky)"
        />
      </div>

      {/* Progress */}
      <div className="flex items-center justify-between mb-5">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
          Word {i + 1} of {total}
        </div>
        <div className="flex gap-1.5">
          {WORDS.map((_, idx) => (
            <span
              key={idx}
              className="w-2 h-2 rounded-full transition-colors"
              style={{
                background:
                  idx < i
                    ? "var(--jade)"
                    : idx === i
                      ? "var(--cinnabar)"
                      : "var(--border)",
              }}
            />
          ))}
        </div>
      </div>

      {/* Word display */}
      <div
        key={i}
        className="flex items-start justify-between gap-4 mb-2 fade-in"
      >
        <button
          type="button"
          onClick={handlePlay}
          aria-label={`Hear ${word.pinyin}`}
          className="font-hanzi text-[88px] sm:text-[112px] leading-[0.95] tracking-tight text-foreground hover:text-cinnabar-deep transition-colors text-left"
          style={{ fontWeight: 600 }}
        >
          {word.hanzi}
        </button>
        <button
          type="button"
          onClick={handlePlay}
          aria-label="Play audio"
          className="shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-cinnabar text-white grid place-items-center text-xl btn-3d hover:brightness-105 active:scale-95 transition-transform"
        >
          🔊
        </button>
      </div>

      {/* Tone-colored pinyin + gloss */}
      <div className="flex items-baseline gap-3 mb-7 fade-in">
        <div
          className="text-xl sm:text-2xl font-semibold tracking-wide flex gap-2"
          aria-label={word.pinyin}
        >
          {splitPinyin(word.pinyin).map((s, idx) => (
            <span key={idx} style={{ color: toneColor(s.tone) }}>
              {s.syllable}
            </span>
          ))}
        </div>
        <div className="text-sm text-muted-foreground">· {word.gloss}</div>
      </div>

      {/* Trace hint (visual only for v1; full tracing is /write) */}
      <div
        className="relative h-32 sm:h-36 rounded-2xl border border-dashed border-border bg-background grid place-items-center mb-6 overflow-hidden"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, transparent 0 8px, rgba(0,0,0,0.018) 8px 9px)",
        }}
      >
        <div
          aria-hidden
          className="font-hanzi absolute inset-0 grid place-items-center text-foreground/[0.08] select-none"
          style={{ fontWeight: 500, fontSize: "min(40vw, 180px)" }}
        >
          {word.hanzi}
        </div>
        <div className="relative text-xs text-muted-foreground">
          Tap the character or the speaker to hear it
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setDone(true)}
          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
        >
          Skip the demo
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-foreground text-background text-[14px] font-bold hover:brightness-110 active:scale-[0.97] transition-all"
        >
          {played[i] ? "Got it" : "Next"} →
        </button>
      </div>
    </div>
  );
}
