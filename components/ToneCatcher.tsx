"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { grades, type Word } from "@/lib/curriculum";
import { readPlacement } from "@/lib/placement";

type Phase = "idle" | "playing" | "done";

const ROUND_MS = 30_000;
const FEEDBACK_MS = 350;

function toneOf(pinyin: string): number {
  if (/[āēīōūǖ]/.test(pinyin)) return 1;
  if (/[áéíóúǘ]/.test(pinyin)) return 2;
  if (/[ǎěǐǒǔǚ]/.test(pinyin)) return 3;
  if (/[àèìòùǜ]/.test(pinyin)) return 4;
  return 5; // neutral / no tone mark
}

const TONE_LABEL: Record<number, { mark: string; en: string; color: string }> = {
  1: { mark: "ā", en: "Flat",    color: "var(--cinnabar)" },
  2: { mark: "á", en: "Rising",  color: "var(--jade)" },
  3: { mark: "ǎ", en: "Dip",     color: "var(--sky)" },
  4: { mark: "à", en: "Fall",    color: "var(--plum)" },
  5: { mark: "a", en: "Neutral", color: "var(--muted-foreground)" },
};

function pickPool(hskLevel: number): Word[] {
  const out: Word[] = [];
  for (const g of grades) {
    for (const l of g.lessons) {
      for (const w of l.words) {
        if (w.hanzi.length !== 1) continue; // single-char only for clean tone display
        if (w.hsk && w.hsk <= hskLevel + 1) out.push(w);
      }
    }
  }
  // Dedup by hanzi
  const seen = new Set<string>();
  return out.filter((w) =>
    seen.has(w.hanzi) ? false : (seen.add(w.hanzi), true),
  );
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function ToneCatcher() {
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pool, setPool] = useState<Word[]>([]);
  const [queue, setQueue] = useState<Word[]>([]);
  const [current, setCurrent] = useState<Word | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_MS);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "miss"; correct: number } | null>(null);
  const [bestSession, setBestSession] = useState(0);

  const lockRef = useRef(false);

  useEffect(() => {
    setMounted(true);
    const lvl = readPlacement().unlocked;
    setPool(pickPool(lvl));
    try {
      const raw = window.localStorage.getItem("ink.tone-catcher.best");
      if (raw) setBestSession(parseInt(raw, 10) || 0);
    } catch {}
  }, []);

  const startRound = useCallback(() => {
    const shuffled = shuffle(pool);
    setQueue(shuffled);
    setCurrent(shuffled[0] ?? null);
    setScore(0);
    setCombo(0);
    setBest(0);
    setTimeLeft(ROUND_MS);
    setFeedback(null);
    lockRef.current = false;
    setPhase("playing");
  }, [pool]);

  // Tick
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        const next = t - 100;
        if (next <= 0) {
          window.clearInterval(id);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [phase]);

  // End when timer hits 0
  useEffect(() => {
    if (phase === "playing" && timeLeft <= 0) {
      setPhase("done");
      setBestSession((prev) => {
        const next = Math.max(prev, score);
        try {
          window.localStorage.setItem(
            "ink.tone-catcher.best",
            String(next),
          );
        } catch {}
        return next;
      });
    }
  }, [phase, timeLeft, score]);

  const onTap = (tone: number) => {
    if (phase !== "playing" || !current || lockRef.current) return;
    lockRef.current = true;
    const correct = toneOf(current.pinyin);
    const right = tone === correct;
    if (right) {
      setScore((s) => s + 1);
      setCombo((c) => {
        const nc = c + 1;
        setBest((b) => Math.max(b, nc));
        return nc;
      });
      setFeedback({ kind: "ok", correct });
    } else {
      setCombo(0);
      setFeedback({ kind: "miss", correct });
    }

    window.setTimeout(() => {
      setFeedback(null);
      setQueue((q) => {
        const next = q.slice(1);
        if (next.length === 0) {
          // refill pool, keep going until timer ends
          const refill = shuffle(pool);
          setCurrent(refill[0] ?? null);
          lockRef.current = false;
          return refill;
        }
        setCurrent(next[0]);
        lockRef.current = false;
        return next;
      });
    }, FEEDBACK_MS);
  };

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-[200px]" />;
  }

  return (
    <section
      className="rounded-3xl border border-border overflow-hidden relative"
      style={{
        background:
          "linear-gradient(155deg, var(--sky-soft) 0%, var(--surface) 70%)",
        boxShadow: "0 7px 15px -5px var(--sky-deep), 0 12px 24px -10px rgba(72,127,168,0.3), inset 0 1px 0 rgba(255,255,255,0.6)",
      }}
    >
      {/* Ink wash blob */}
      <span
        aria-hidden
        className="absolute -left-8 -bottom-12 w-44 h-44 rounded-full opacity-15 pointer-events-none"
        style={{
          background: "radial-gradient(circle, var(--sky) 0%, transparent 70%)",
        }}
      />

      <div className="relative p-5 sm:p-6">
        <div className="flex items-start gap-4 mb-4">
          <div
            className="grid place-items-center w-12 h-12 rounded-2xl bg-sky text-white font-hanzi text-2xl shrink-0"
            style={{
              fontWeight: 700,
              boxShadow: "0 6px 12px -4px var(--sky-deep), inset 0 1px 0 rgba(255,255,255,0.25)",
            }}
            aria-hidden
          >
            声
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-[0.22em] text-sky-deep font-bold mb-0.5">
              Tone Catcher · 声调战
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
              {phase === "idle" && "30 seconds — what tone is it?"}
              {phase === "playing" && `Score ${score} · combo ${combo}`}
              {phase === "done" && `${score} caught`}
            </h3>
          </div>
          {bestSession > 0 && phase !== "playing" && (
            <div className="text-right shrink-0">
              <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-bold">
                Best
              </div>
              <div className="text-xl font-extrabold tabular-nums">
                {bestSession}
              </div>
            </div>
          )}
        </div>

        {phase === "idle" && (
          <button
            type="button"
            onClick={startRound}
            disabled={pool.length === 0}
            className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-foreground text-background text-sm font-bold transition-all duration-150 active:translate-y-1 disabled:opacity-50"
            style={{ boxShadow: "0 6px 12px -4px var(--border)" }}
          >
            Start →
          </button>
        )}

        {phase === "playing" && current && (
          <>
            {/* Timer bar */}
            <div className="h-2 rounded-full bg-muted overflow-hidden mb-4">
              <div
                className={`h-full transition-all ${timeLeft < 5000 ? "bg-cinnabar animate-pulse" : "bg-sky"}`}
                style={{ width: `${(timeLeft / ROUND_MS) * 100}%` }}
              />
            </div>

            {/* Hanzi prompt */}
            <div className="text-center py-3 mb-4">
              <div
                className={`font-hanzi leading-none transition-all duration-200 ${
                  feedback?.kind === "ok"
                    ? "text-jade-deep scale-110"
                    : feedback?.kind === "miss"
                      ? "text-cinnabar-deep"
                      : "text-foreground"
                }`}
                style={{
                  fontSize: "clamp(64px, 16vw, 112px)",
                  fontWeight: 600,
                }}
              >
                {current.hanzi}
              </div>
              <div
                className={`text-base mt-1 tabular-nums tracking-wide ${
                  feedback ? "opacity-100" : "opacity-0"
                } transition-opacity`}
              >
                {current.pinyin}
              </div>
            </div>

            {/* Tone buttons */}
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((t) => {
                const meta = TONE_LABEL[t];
                const isCorrect =
                  feedback !== null && feedback.correct === t;
                const isPicked = feedback?.kind === "miss";
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onTap(t)}
                    disabled={lockRef.current}
                    className="rounded-xl border-2 border-border bg-background py-3 transition-all duration-150 active:translate-y-0.5 hover:border-foreground/40"
                    style={{
                      boxShadow: isCorrect
                        ? "0 0 0 2px var(--jade), 0 3px 0 var(--border)"
                        : "0 5px 9px -3px var(--border)",
                      background: isCorrect
                        ? "var(--jade-soft)"
                        : isPicked && t !== feedback?.correct
                          ? "var(--background)"
                          : undefined,
                    }}
                  >
                    <div
                      className="font-hanzi text-2xl leading-none"
                      style={{ color: meta.color, fontWeight: 700 }}
                    >
                      {meta.mark}
                    </div>
                    <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mt-1">
                      {meta.en}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="text-center mt-3 text-[11px] text-muted-foreground tabular-nums">
              {(timeLeft / 1000).toFixed(1)}s · best combo {best}
            </div>
          </>
        )}

        {phase === "done" && (
          <div className="fade-up">
            <div className="grid grid-cols-3 gap-3 mb-5">
              <Stat label="Caught" value={score} />
              <Stat label="Best combo" value={best} />
              <Stat
                label="vs best"
                value={
                  bestSession > 0
                    ? score >= bestSession
                      ? "PB ✓"
                      : `-${bestSession - score}`
                    : "—"
                }
              />
            </div>
            <button
              type="button"
              onClick={startRound}
              className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-foreground text-background text-sm font-bold transition-all duration-150 active:translate-y-1"
              style={{ boxShadow: "0 6px 12px -4px var(--border)" }}
            >
              Play again →
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-background/80 border border-border px-3 py-3 text-center">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">
        {label}
      </div>
      <div className="text-xl font-extrabold tabular-nums leading-none">
        {value}
      </div>
    </div>
  );
}
