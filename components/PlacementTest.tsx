"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Word } from "@/lib/curriculum";
import { decks } from "@/lib/hsk-decks";
import type { HSKCourseLevel } from "@/lib/hsk-courses";
import { unlockLevel } from "@/lib/placement";
import { logMistake } from "@/lib/progress";
import { speak } from "@/lib/speak";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import InkBuddy from "@/components/InkBuddy";
import { Volume2 } from "lucide-react";

const LEVEL_TINT: Record<
  HSKCourseLevel,
  { ink: string; solid: string; deep: string; soft: string; chineseLabel: string }
> = {
  1: { ink: "text-cinnabar-deep", solid: "bg-cinnabar", deep: "var(--cinnabar-deep)", soft: "var(--cinnabar-soft)", chineseLabel: "一级" },
  2: { ink: "text-jade-deep",     solid: "bg-jade",     deep: "var(--jade-deep)",     soft: "var(--jade-soft)",     chineseLabel: "二级" },
  3: { ink: "text-sky-deep",      solid: "bg-sky",      deep: "var(--sky-deep)",      soft: "var(--sky-soft)",      chineseLabel: "三级" },
  4: { ink: "text-plum",          solid: "bg-plum",     deep: "var(--plum-deep)",     soft: "var(--plum-soft)",     chineseLabel: "四级" },
  5: { ink: "text-apricot-deep",  solid: "bg-apricot",  deep: "var(--apricot-deep)",  soft: "var(--apricot-soft)",  chineseLabel: "五级" },
  6: { ink: "text-rose-deep",     solid: "bg-rose",     deep: "var(--rose-deep)",     soft: "var(--rose-soft)",     chineseLabel: "六级" },
  7: { ink: "text-ocean-deep",    solid: "bg-ocean",    deep: "var(--ocean-deep)",    soft: "var(--ocean-soft)",    chineseLabel: "七级" },
  8: { ink: "text-forest-deep",   solid: "bg-forest",   deep: "var(--forest-deep)",   soft: "var(--forest-soft)",   chineseLabel: "八级" },
  9: { ink: "text-bronze-deep",   solid: "bg-bronze",   deep: "var(--bronze-deep)",   soft: "var(--bronze-soft)",   chineseLabel: "九级" },
};

function TonedPinyin({ pinyin, big = false }: { pinyin: string; big?: boolean }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className={big ? "text-xl tracking-wide" : "text-base tracking-wide"}>
      {parts.map((p, idx) => (
        <span
          key={idx}
          style={{ color: toneColor(p.tone) }}
          className="font-semibold"
        >
          {p.syllable}
          {idx < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

const TOTAL_Q = 10;
const STARTING_LIVES = 3;
const FEEDBACK_MS = 900;

// Three question kinds — like a mini HSK exam:
//   meaning  · show hanzi+pinyin, pick English meaning
//   pinyin   · show hanzi ONLY, pick correct pinyin (tests reading)
//   listen   · play audio only, pick which hanzi was said (tests listening)
type QKind = "meaning" | "pinyin" | "listen";
type Q = {
  kind: QKind;
  word: Word;
  choices: string[];
  answerIdx: number;
};

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Every round = 4 meaning + 3 pinyin + 3 listen, shuffled — so the
// first 3 questions aren't always 词义、词义、词义.
function makeKindPlan(): QKind[] {
  return shuffle<QKind>([
    "meaning", "meaning", "meaning", "meaning",
    "pinyin",  "pinyin",  "pinyin",
    "listen",  "listen",  "listen",
  ]);
}

function buildQuestion(kind: QKind, word: Word, pool: Word[]): Q {
  if (kind === "meaning") {
    const distractors = shuffle(
      pool.filter((w) => w.english !== word.english),
    ).slice(0, 3);
    const choices = shuffle([word, ...distractors]).map((w) => w.english);
    return { kind, word, choices, answerIdx: choices.indexOf(word.english) };
  }
  if (kind === "pinyin") {
    const distractors = shuffle(
      pool.filter((w) => w.pinyin !== word.pinyin),
    ).slice(0, 3);
    const choices = shuffle([word, ...distractors]).map((w) => w.pinyin);
    return { kind, word, choices, answerIdx: choices.indexOf(word.pinyin) };
  }
  // listen — pick the hanzi from 4 options after hearing audio
  const distractors = shuffle(
    pool.filter((w) => w.hanzi !== word.hanzi),
  ).slice(0, 3);
  const choices = shuffle([word, ...distractors]).map((w) => w.hanzi);
  return { kind, word, choices, answerIdx: choices.indexOf(word.hanzi) };
}

function buildQuiz(level: HSKCourseLevel): Q[] {
  const pool = decks.find((d) => d.hsk === level)?.words ?? decks[0].words;
  const picked = shuffle(pool).slice(0, Math.min(TOTAL_Q, pool.length));
  const plan = makeKindPlan();
  return picked.map((word, i) => buildQuestion(plan[i] ?? "meaning", word, pool));
}

const KIND_LABEL: Record<QKind, { zh: string; en: string }> = {
  meaning: { zh: "选择正确的意思", en: "Pick the meaning" },
  pinyin:  { zh: "选择正确的拼音",  en: "Pick the pinyin" },
  listen:  { zh: "听音选字",        en: "Listen and pick" },
};

export default function PlacementTest({
  level,
  onClose,
  onPass,
}: {
  level: HSKCourseLevel;
  onClose: () => void;
  onPass?: () => void;
}) {
  const questions = useMemo(() => buildQuiz(level), [level]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [lives, setLives] = useState(STARTING_LIVES);
  const [done, setDone] = useState(false);
  const [failedOut, setFailedOut] = useState(false);
  const [shake, setShake] = useState(false);
  // Intro phase — Duolingo-style "Are you ready?" splash before the
  // first question. Showed up because users complained about being
  // dropped straight into the quiz with no explanation of how it works
  // ("点 HSK 9 进去就直接考试了"). Phase machine: intro → playing → done.
  const [started, setStarted] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !done) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, done]);

  const passed = done && !failedOut;
  const q = questions[i];
  const answered = picked !== null;
  const isRight = answered && picked === q.answerIdx;
  // Hoisted up so the intro AND results screens (which render before
  // the playing screen below) can read it. Previously declared just
  // before the playing return block.
  const tint = LEVEL_TINT[level];

  // Auto-play audio when a listen-type question becomes active
  useEffect(() => {
    if (done) return;
    if (q?.kind === "listen") {
      const t = window.setTimeout(() => speak(q.word.hanzi), 250);
      return () => window.clearTimeout(t);
    }
  }, [i, q, done]);

  const choose = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const right = idx === questions[i].answerIdx;
    const nextLives = right ? lives : lives - 1;
    if (right) setCorrect((c) => c + 1);
    else {
      setLives(nextLives);
      logMistake(questions[i].word.hanzi);
      setShake(true);
      setTimeout(() => setShake(false), 400);
    }

    setTimeout(() => {
      if (nextLives <= 0) {
        setDone(true);
        setFailedOut(true);
        return;
      }
      if (i + 1 >= questions.length) {
        setDone(true);
        setFailedOut(false);
        unlockLevel(level);
        onPass?.();
        return;
      }
      setI(i + 1);
      setPicked(null);
    }, FEEDBACK_MS);
  };

  // ── Intro screen ──────────────────────────────────────────────────
  // Shown before any question. Tells the user what they're about to do
  // and gives them a moment to cancel out before lives start ticking.
  if (!started) {
    return (
      <Overlay>
        <div className="w-full max-w-md rounded-3xl border-2 bg-surface p-6 sm:p-8 fade-up text-center" style={{ borderColor: tint.deep, boxShadow: `0 18px 36px -12px ${tint.deep}, 0 4px 10px -4px rgba(13,17,36,0.15)` }}>
          {/* Big level seal */}
          <div
            className={`mx-auto grid place-items-center w-20 h-20 sm:w-24 sm:h-24 rounded-2xl ${tint.solid} text-white font-hanzi text-3xl sm:text-4xl mb-4`}
            style={{ fontWeight: 700, boxShadow: `0 8px 16px -6px ${tint.deep}` }}
            aria-hidden
          >
            {level}
          </div>

          <div className={`text-[11px] uppercase tracking-[0.28em] ${tint.ink} font-extrabold mb-2`}>
            Placement test
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
            HSK {level}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-5 px-2">
            10 questions · 3 lives · ~2 minutes.
            <br />
            Pass and HSK {level} unlocks as your current course.
          </p>

          {/* Rule badges — what counts as a mistake, what unlocks. Keeps
              the screen informative without being a wall of text. */}
          <div className="grid grid-cols-3 gap-2 mb-6 text-[10px] uppercase tracking-[0.18em] font-bold text-muted-foreground">
            <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/40">
              <span className="text-foreground text-base font-extrabold tabular-nums">10</span>
              questions
            </div>
            <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/40">
              <span className="text-foreground text-base">❤️❤️❤️</span>
              lives
            </div>
            <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/40">
              <span className="text-foreground text-base font-extrabold tabular-nums">~2m</span>
              total
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              startedAt.current = Date.now();
              setStarted(true);
            }}
            // Duolingo-style chunky CTA — solid color, hard 4px bottom
            // ledge in the level tint's deep shade, presses flush on
            // active. The visual weight is the difference between "go
            // away placement test" and "okay, let's do this."
            // Derive the body color from the deep one (just lighter
            // mix) so we don't have to thread another field through
            // LEVEL_TINT for every level.
            className="btn-duo mb-2"
            style={{
              background: `color-mix(in oklab, ${tint.deep} 78%, white)`,
              color: "#fff",
              ["--btn-shadow" as never]: tint.deep,
            }}
          >
            Start the test →
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-duo btn-duo-ghost btn-duo-sm"
          >
            Maybe later
          </button>
        </div>
      </Overlay>
    );
  }

  // ── Results screen ────────────────────────────────────────────────
  if (done) {
    return (
      <Overlay>
        <div className="w-full max-w-lg rounded-3xl border-2 border-foreground bg-surface p-7 sm:p-9 fade-up text-center">
          <div className="font-hanzi text-6xl mb-3" style={{ fontWeight: 700, color: passed ? "var(--jade-deep)" : "var(--muted-foreground)" }} aria-hidden>
            {passed ? "通" : "练"}
          </div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
            Placement · HSK {level}
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-3">
            {passed ? `通过！HSK ${level} 已解锁。` : "三条命用完了。"}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed mb-6">
            {passed
              ? `你答对了 ${correct}/${questions.length}，还剩 ${lives} 颗❤️。HSK ${level} 现在是你的当前课程。`
              : `答对 ${correct} 题就用完了三条命。再练练，10 题，3 颗心。`}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-foreground text-background text-sm font-bold hover:brightness-110 active:scale-[0.97] transition-all"
          >
            {passed ? `打开 HSK ${level} →` : "返回"}
          </button>
        </div>
      </Overlay>
    );
  }

  // ── Test screen ───────────────────────────────────────────────────
  const progressPct = ((i + (answered ? 1 : 0)) / questions.length) * 100;

  return (
    <Overlay>
      <div className="w-full max-w-2xl flex flex-col h-full sm:h-auto sm:max-h-[90vh] relative">
        {/* Floating mascot — top-left, reacts to last answer */}
        <div className="hidden sm:block absolute -left-20 top-16 z-10 pointer-events-none">
          <InkBuddy
            size={72}
            mood={
              answered
                ? isRight
                  ? "happy"
                  : "idle"
                : "wave"
            }
            tint={tint.deep}
          />
        </div>

        {/* Top bar: close · progress · hearts. Tighter on mobile — was
            pt-2 mb-5 with h-9 controls; now compact. Mirrors what the
            lesson session uses so muscle memory carries over. */}
        <div className="flex items-center gap-2.5 px-1 pt-1 sm:pt-0 mb-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Quit"
            className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors text-lg shrink-0"
          >
            ✕
          </button>

          <div className="flex-1 min-w-0">
            <div className={`text-[10px] uppercase tracking-[0.18em] ${tint.ink} font-bold tabular-nums mb-1`}>
              HSK {level} · {i + 1}/{questions.length}
            </div>
            <div className="h-2.5 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full ${tint.solid} transition-all duration-500 ease-out`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <Lives lives={lives} />
        </div>

        {/* Question card. Tightened on mobile to fit one viewport:
            p-6 → p-4 (16px instead of 24px), mb-5 → mb-2 on the eyebrow,
            mb-6 → mb-3 between prompt and choices, hanzi 88 → 56. */}
        <div
          className={`flex-1 sm:flex-none rounded-3xl border-2 bg-surface p-4 sm:p-8 relative overflow-hidden ${
            shake ? "shake" : ""
          }`}
          style={{
            borderColor: tint.deep,
            boxShadow: `0 8px 18px -6px ${tint.deep}, 0 18px 40px -16px rgba(0,0,0,0.18)`,
          }}
        >
          {/* Decorative tinted corner glow */}
          <span
            aria-hidden
            className="absolute -right-12 -top-12 w-40 h-40 rounded-full opacity-30 pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${tint.deep} 0%, transparent 70%)`,
            }}
          />

          <div className={`relative text-[10px] uppercase tracking-[0.18em] ${tint.ink} font-bold mb-2 sm:mb-4 flex items-center gap-1.5`}>
            <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: tint.deep }} aria-hidden />
            {KIND_LABEL[q.kind].en}
          </div>

          <div className="relative mb-3 sm:mb-6 flex flex-col items-center text-center gap-1.5 sm:gap-3">
            {q.kind === "listen" ? (
              <>
                <button
                  type="button"
                  onClick={() => speak(q.word.hanzi)}
                  aria-label="Play audio"
                  className="grid place-items-center w-[100px] h-[100px] sm:w-[170px] sm:h-[170px] rounded-full text-white transition-transform active:scale-[0.96] hover:scale-[1.03]"
                  style={{
                    background: tint.deep,
                    boxShadow: `0 10px 24px -8px ${tint.deep}, 0 18px 36px -12px rgba(0,0,0,0.25)`,
                  }}
                >
                  <Volume2 className="w-12 h-12 sm:w-20 sm:h-20" aria-hidden />
                </button>
                <div className="text-[11px] sm:text-sm text-muted-foreground">
                  Tap to play again
                </div>
              </>
            ) : (
              <>
                <div
                  className="font-hanzi text-[56px] sm:text-[96px] leading-[0.95] tracking-tight"
                  style={{ fontWeight: 600 }}
                >
                  {q.word.hanzi}
                </div>
                {q.kind === "meaning" && (
                  <div className="text-sm sm:text-lg">
                    <TonedPinyin pinyin={q.word.pinyin} />
                  </div>
                )}
                {/* Tiny corner speaker — was a full pill that ate a row.
                    Same affordance, zero footprint. */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speak(q.word.hanzi);
                  }}
                  aria-label="Listen"
                  className="absolute top-0 right-0 grid place-items-center w-9 h-9 rounded-full bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <Volume2 className="w-4 h-4" aria-hidden />
                </button>
              </>
            )}
          </div>

          {/* 2-col grid on phone for short choices (hanzi / pinyin),
              1-col when choices are long English meanings. Halves the
              vertical footprint of the answer area on mobile. */}
          <div className={`grid gap-2 sm:gap-3 ${q.kind === "meaning" ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2"}`}>
            {q.choices.map((c, idx) => {
              const isCorrect = idx === q.answerIdx;
              const isPicked = idx === picked;
              let stateCls =
                "border-border bg-background hover:border-foreground/40 hover:-translate-y-0.5";
              if (answered) {
                if (isCorrect)
                  stateCls = "border-jade bg-jade-soft/60 text-jade-deep";
                else if (isPicked)
                  stateCls =
                    "border-cinnabar bg-cinnabar-soft/40 text-cinnabar-deep";
                else stateCls = "border-border bg-background opacity-50";
              }
              const choiceText =
                q.kind === "listen" ? (
                  <span className="font-hanzi text-3xl" style={{ fontWeight: 600 }}>
                    {c}
                  </span>
                ) : q.kind === "pinyin" ? (
                  <TonedPinyin pinyin={c} />
                ) : (
                  c
                );
              return (
                <button
                  key={idx}
                  onClick={() => choose(idx)}
                  disabled={answered}
                  className={`relative text-left rounded-2xl border-2 px-3.5 py-3 sm:px-5 sm:py-4 text-[14px] sm:text-base font-bold transition-all ${stateCls}`}
                  style={{
                    boxShadow:
                      answered && isCorrect
                        ? "0 6px 12px -4px var(--jade-deep)"
                        : answered && isPicked
                          ? "0 6px 12px -4px var(--cinnabar-deep)"
                          : "0 5px 9px -3px var(--border)",
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="grid place-items-center w-6 h-6 rounded-xl bg-muted/60 text-[11px] font-bold text-muted-foreground shrink-0">
                      {idx + 1}
                    </span>
                    <span className="min-w-0">{choiceText}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom feedback banner */}
        <div
          className={`mt-4 rounded-2xl px-5 py-4 transition-all ${
            !answered
              ? "opacity-0 pointer-events-none"
              : isRight
                ? "bg-jade-soft/70 border-2 border-jade text-jade-deep"
                : "bg-cinnabar-soft/60 border-2 border-cinnabar text-cinnabar-deep"
          }`}
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-extrabold mb-0.5">
                {isRight ? "Nice!" : "Not quite"}
              </div>
              {!isRight && (
                <div className="text-xs">
                  Answer: <span className="font-bold">{q.choices[q.answerIdx]}</span>
                </div>
              )}
            </div>
            <div className="text-xs font-bold tabular-nums opacity-70">
              {i + 1}/{questions.length}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes shake {
          0%,
          100% {
            transform: translateX(0);
          }
          20%,
          60% {
            transform: translateX(-6px);
          }
          40%,
          80% {
            transform: translateX(6px);
          }
        }
        .shake {
          animation: shake 0.35s ease-in-out;
        }
      `}</style>
    </Overlay>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  // Synchronous client check kills the one-frame flash from the old
  // `useState(false) + useEffect(() => setMounted(true))` pattern. On
  // SSR we render nothing; on client first paint we already know
  // document exists and portal immediately. No empty frame in between.
  const [canPortal] = useState(() => typeof document !== "undefined");
  if (!canPortal) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[120] grid place-items-center bg-background/95 backdrop-blur-sm overflow-y-auto"
      // Inset for the iPhone notch / Dynamic Island at the top AND the
      // home-bar indicator at the bottom. Without this the X / progress
      // row of the placement test sat under the Dynamic Island.
      style={{
        paddingTop: "max(env(safe-area-inset-top), 16px)",
        paddingBottom: "max(env(safe-area-inset-bottom), 16px)",
        paddingLeft: "max(env(safe-area-inset-left), 16px)",
        paddingRight: "max(env(safe-area-inset-right), 16px)",
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

function Lives({ lives }: { lives: number }) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`${lives} of ${STARTING_LIVES} lives left`}
    >
      {Array.from({ length: STARTING_LIVES }).map((_, idx) => {
        const lost = idx >= lives;
        return (
          <span
            key={idx}
            className="text-xl leading-none transition-all"
            style={{
              opacity: lost ? 0.2 : 1,
              filter: lost ? "grayscale(1)" : "none",
              transform: lost ? "scale(0.85)" : "scale(1)",
            }}
            aria-hidden
          >
            {lost ? "🤍" : "❤️"}
          </span>
        );
      })}
    </div>
  );
}
