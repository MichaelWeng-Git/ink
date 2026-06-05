"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { createPortal } from "react-dom";
import { speak } from "@/lib/speak";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import {
  todayType,
  todayKey,
  label as challengeLabel,
  saveRun,
  saveBadge,
  type ChallengeType,
} from "@/lib/daily-challenge";
import { readPlacement } from "@/lib/placement";
import type { HSKCourseLevel } from "@/lib/hsk-courses";
import {
  nextExercise,
  normalizePinyin,
  rankFromScore,
  medalLabel,
  type GameExercise,
  type ChoiceExercise,
  type TypeExercise,
} from "@/lib/challenge-game";
import { logMistake } from "@/lib/progress";

const ROUND_SECONDS = 60;
const WRONG_PENALTY_SEC = 3;

const TYPE_TINT: Record<
  ChallengeType,
  { ink: string; solid: string; deep: string; soft: string }
> = {
  vocab:   { ink: "text-cinnabar-deep", solid: "bg-cinnabar", deep: "var(--cinnabar-deep)", soft: "var(--cinnabar-soft)" },
  reading: { ink: "text-sky-deep",      solid: "bg-sky",      deep: "var(--sky-deep)",      soft: "var(--sky-soft)" },
  writing: { ink: "text-plum",          solid: "bg-plum",     deep: "var(--plum)",          soft: "var(--plum-soft)" },
  mixed:   { ink: "text-jade-deep",     solid: "bg-jade",     deep: "var(--jade-deep)",     soft: "var(--jade-soft)" },
};

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="tracking-wide">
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

type Phase = "intro" | "playing" | "done";

export default function DailyChallengeGame() {
  const [mounted, setMounted] = useState(false);
  const [level, setLevel] = useState<HSKCourseLevel>(1);
  const [phase, setPhase] = useState<Phase>("intro");

  useEffect(() => {
    setMounted(true);
    setLevel(readPlacement().unlocked);
  }, []);

  const type = todayType();
  const tint = TYPE_TINT[type];
  const labels = challengeLabel(type);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-[60vh]" />;
  }

  if (phase === "intro") {
    return (
      <IntroScreen
        type={type}
        level={level}
        labels={labels}
        tint={tint}
        onStart={() => setPhase("playing")}
      />
    );
  }

  return (
    <GameOverlay
      type={type}
      level={level}
      tint={tint}
      onExit={() => setPhase("intro")}
    />
  );
}

// ─── Intro screen ────────────────────────────────────────────────

function IntroScreen({
  type,
  level,
  labels,
  tint,
  onStart,
}: {
  type: ChallengeType;
  level: HSKCourseLevel;
  labels: { zh: string; en: string };
  tint: (typeof TYPE_TINT)[ChallengeType];
  onStart: () => void;
}) {
  const rules: Record<ChallengeType, string> = {
    vocab: "看汉字选意思。每对一题，连击 +1；错了扣 3 秒。",
    reading: "句子里挖个空，从 4 个候选词里选对那个。",
    writing: "看汉字打拼音（不带声调），按 Enter 提交。",
    mixed: "三种题型混着出。词义、填空、拼写，每天换花样。",
  };

  return (
    <section
      className="rounded-3xl border-2 bg-surface p-7 sm:p-10 fade-up relative overflow-hidden"
      style={{
        borderColor: tint.deep,
        boxShadow: `0 8px 18px -6px ${tint.deep}, 0 20px 40px -16px rgba(0,0,0,0.18)`,
      }}
    >
      <span
        aria-hidden
        className="absolute -right-16 -top-16 w-56 h-56 rounded-full opacity-25 pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${tint.deep} 0%, transparent 70%)`,
        }}
      />

      <div className="relative flex items-start gap-5 mb-6">
        <div
          className={`grid place-items-center w-16 h-16 rounded-2xl ${tint.solid} text-white font-hanzi text-3xl shrink-0`}
          style={{ boxShadow: `0 7px 15px -5px ${tint.deep}`, fontWeight: 700 }}
        >
          {type === "vocab"
            ? "词"
            : type === "writing"
              ? "写"
              : type === "reading"
                ? "读"
                : "综"}
        </div>
        <div className="min-w-0">
          <div className={`text-[11px] uppercase tracking-[0.22em] ${tint.ink} font-bold mb-1`}>
            今日挑战 · {labels.en} · HSK {level}
          </div>
          <h1 className="text-3xl sm:text-[40px] font-extrabold tracking-tight leading-tight">
            速通词战
          </h1>
        </div>
      </div>

      <p className="text-sm sm:text-base text-foreground/80 leading-relaxed mb-6 max-w-xl">
        {rules[type]}
      </p>

      <ul className="grid grid-cols-3 gap-3 mb-7 max-w-md">
        <Pill label="时间" value={`${ROUND_SECONDS}s`} />
        <Pill label="答错扣" value={`-${WRONG_PENALTY_SEC}s`} />
        <Pill label="评级" value="铜 银 金" />
      </ul>

      <button
        type="button"
        onClick={onStart}
        className={`inline-flex items-center justify-center h-14 px-8 rounded-full text-white text-base font-extrabold tracking-tight ${tint.solid} active:scale-[0.97] transition-all hover:brightness-110`}
        style={{ boxShadow: `0 7px 15px -5px ${tint.deep}` }}
      >
        开始 · Start →
      </button>
    </section>
  );
}

function Pill({ label, value }: { label: string; value: string }) {
  return (
    <li className="rounded-xl border border-border bg-background px-3 py-2.5 text-center">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">
        {label}
      </div>
      <div className="text-base font-extrabold tabular-nums leading-none">
        {value}
      </div>
    </li>
  );
}

// ─── Game overlay (timer, score, exercise loop) ──────────────────

function GameOverlay({
  type,
  level,
  tint,
  onExit,
}: {
  type: ChallengeType;
  level: HSKCourseLevel;
  tint: (typeof TYPE_TINT)[ChallengeType];
  onExit: () => void;
}) {
  const [exercise, setExercise] = useState<GameExercise>(() =>
    nextExercise(type, level),
  );
  const [timeLeftMs, setTimeLeftMs] = useState(ROUND_SECONDS * 1000);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [shake, setShake] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [phase, setPhase] = useState<"playing" | "done">("playing");
  const startedAt = useRef(Date.now());
  const advanceTimer = useRef<number | null>(null);
  const persisted = useRef(false);

  // Countdown
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setTimeLeftMs((t) => {
        if (t <= 100) {
          window.clearInterval(id);
          setPhase("done");
          return 0;
        }
        return t - 100;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [phase]);

  // Lock body scroll
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Persist run when game ends
  useEffect(() => {
    if (phase !== "done" || persisted.current) return;
    persisted.current = true;
    const attempted = correct + wrong;
    const accuracy = attempted === 0 ? 0 : correct / attempted;
    // Simple, fair-feeling scoring tuned to a "good" run = ~75
    const raw =
      correct * 6 + Math.max(0, accuracy - 0.5) * 30 + Math.min(maxCombo, 10) * 1.5;
    const score = Math.max(0, Math.min(100, Math.round(raw)));
    const date = todayKey();
    saveRun({
      date,
      type,
      level,
      score,
      accuracy,
      elapsedMs: ROUND_SECONDS * 1000 - timeLeftMs,
      completedAt: Date.now(),
    });
    const rank = rankFromScore(score);
    if (rank !== 0) {
      saveBadge({ date, type, level, rank, score });
    }
  }, [phase, correct, wrong, maxCombo, timeLeftMs, type, level]);

  const advanceToNext = () => {
    setExercise(nextExercise(type, level));
    setPicked(null);
    setRevealed(false);
    setTypedInput("");
  };

  const onCorrect = () => {
    setCorrect((c) => c + 1);
    setCombo((c) => {
      const next = c + 1;
      setMaxCombo((m) => Math.max(m, next));
      return next;
    });
  };

  const onWrong = (hanzi: string) => {
    setWrong((w) => w + 1);
    setCombo(0);
    setTimeLeftMs((t) => Math.max(0, t - WRONG_PENALTY_SEC * 1000));
    logMistake(hanzi);
    setShake(true);
    setTimeout(() => setShake(false), 380);
  };

  const handleChoice = (idx: number) => {
    if (picked !== null || phase !== "playing") return;
    const ex = exercise as ChoiceExercise;
    setPicked(idx);
    setRevealed(true);
    const isRight = idx === ex.answerIdx;
    if (isRight) onCorrect();
    else onWrong(ex.word.hanzi);

    advanceTimer.current = window.setTimeout(
      () => advanceToNext(),
      isRight ? 380 : 700,
    );
  };

  const handleTypeSubmit = () => {
    if (revealed || phase !== "playing") return;
    const ex = exercise as TypeExercise;
    const guess = normalizePinyin(typedInput);
    if (!guess) return;
    setRevealed(true);
    const isRight = guess === ex.answer;
    if (isRight) onCorrect();
    else onWrong(ex.word.hanzi);
    advanceTimer.current = window.setTimeout(
      () => advanceToNext(),
      isRight ? 420 : 800,
    );
  };

  useEffect(() => {
    return () => {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    };
  }, []);

  // Keyboard: 1-4 for choices, Esc to quit
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onExit();
        return;
      }
      if (phase !== "playing") return;
      if (exercise.kind === "type-pinyin") return; // typing handled by input
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && picked === null) handleChoice(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, exercise, picked]);

  if (phase === "done") {
    const attempted = correct + wrong;
    const accuracy = attempted === 0 ? 0 : correct / attempted;
    const raw =
      correct * 6 + Math.max(0, accuracy - 0.5) * 30 + Math.min(maxCombo, 10) * 1.5;
    const score = Math.max(0, Math.min(100, Math.round(raw)));
    const rank = rankFromScore(score);
    return (
      <DoneOverlay
        score={score}
        correct={correct}
        wrong={wrong}
        maxCombo={maxCombo}
        rank={rank}
        tint={tint}
        onExit={onExit}
      />
    );
  }

  const timeLeftSec = Math.ceil(timeLeftMs / 1000);
  const timePct = (timeLeftMs / (ROUND_SECONDS * 1000)) * 100;
  const lowTime = timeLeftMs <= 10_000;

  return (
    <Overlay>
      <div className={`w-full max-w-2xl flex flex-col h-full sm:h-auto sm:max-h-[90vh] ${shake ? "shake" : ""}`}>
        {/* Top bar */}
        <div className="flex items-center gap-3 px-2 pt-2 sm:pt-0 mb-5">
          <button
            type="button"
            onClick={onExit}
            aria-label="Quit"
            className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors text-xl shrink-0"
          >
            ✕
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <div className={`text-[10px] uppercase tracking-[0.22em] ${tint.ink} font-bold`}>
                {type === "writing"
                  ? "写拼音"
                  : type === "reading"
                    ? "句子填空"
                    : type === "mixed"
                      ? "综合"
                      : "词义"}
              </div>
              <div
                className={`text-sm font-extrabold tabular-nums ${
                  lowTime ? "text-cinnabar-deep" : "text-foreground"
                }`}
                aria-live="polite"
              >
                {timeLeftSec}s
              </div>
            </div>
            <div className="h-3 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ease-linear ${
                  lowTime ? "bg-cinnabar" : tint.solid
                }`}
                style={{ width: `${timePct}%` }}
              />
            </div>
          </div>

          {combo >= 2 ? (
            <div
              className="flex items-center gap-1 px-2.5 h-9 rounded-full bg-cinnabar-soft/60 text-cinnabar-deep text-sm font-extrabold tabular-nums shrink-0"
              aria-label={`${combo} in a row`}
            >
              <span aria-hidden className="font-hanzi">连</span>
              <span>{combo}</span>
            </div>
          ) : (
            <div className="px-2.5 h-9 rounded-full bg-muted text-foreground text-sm font-extrabold tabular-nums grid place-items-center shrink-0">
              {correct}
            </div>
          )}
        </div>

        {exercise.kind === "type-pinyin" ? (
          <TypeCard
            ex={exercise}
            value={typedInput}
            onChange={setTypedInput}
            onSubmit={handleTypeSubmit}
            revealed={revealed}
            tint={tint}
          />
        ) : (
          <ChoiceCard
            ex={exercise}
            picked={picked}
            revealed={revealed}
            onPick={handleChoice}
            tint={tint}
          />
        )}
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

// ─── Cards ───────────────────────────────────────────────────────

function ChoiceCard({
  ex,
  picked,
  revealed,
  onPick,
  tint,
}: {
  ex: ChoiceExercise;
  picked: number | null;
  revealed: boolean;
  onPick: (idx: number) => void;
  tint: (typeof TYPE_TINT)[ChallengeType];
}) {
  return (
    <div
      className="rounded-3xl border-2 bg-surface p-6 sm:p-8 relative overflow-hidden"
      style={{
        borderColor: tint.deep,
        boxShadow: `0 7px 15px -5px ${tint.deep}`,
      }}
    >
      <div className="mb-6 flex flex-col items-center text-center gap-3">
        {ex.prompt.hanzi && (
          <>
            <div
              className="font-hanzi text-[72px] sm:text-[96px] leading-[0.95] tracking-tight"
              style={{ fontWeight: 600 }}
            >
              {ex.prompt.hanzi}
            </div>
            {ex.prompt.pinyin && (
              <div className="text-base sm:text-lg">
                <TonedPinyin pinyin={ex.prompt.pinyin} />
              </div>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (ex.prompt.hanzi) speak(ex.prompt.hanzi);
              }}
              aria-label="Listen"
              className="inline-flex items-center gap-2 h-9 px-3 rounded-full border-2 border-border bg-background text-xs font-bold text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden />
              Listen
            </button>
          </>
        )}
        {ex.prompt.sentence && (
          <div
            className="font-hanzi text-3xl sm:text-4xl leading-snug tracking-tight max-w-xl"
            style={{ fontWeight: 500 }}
          >
            {ex.prompt.sentence}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ex.choices.map((c, idx) => {
          const isCorrect = idx === ex.answerIdx;
          const isPicked = idx === picked;
          let cls =
            "border-border bg-background hover:border-foreground/40 hover:-translate-y-0.5 text-foreground";
          let shadow = "0 5px 9px -3px var(--border)";
          if (revealed) {
            if (isCorrect) {
              cls = "border-jade bg-jade-soft/60 text-jade-deep";
              shadow = "0 6px 12px -4px var(--jade-deep)";
            } else if (isPicked) {
              cls = "border-cinnabar bg-cinnabar-soft/40 text-cinnabar-deep";
              shadow = "0 6px 12px -4px var(--cinnabar-deep)";
            } else {
              cls = "border-border bg-background opacity-50";
              shadow = "0 4px 6px -2px var(--border)";
            }
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onPick(idx)}
              disabled={picked !== null}
              className={`relative text-left rounded-2xl border-2 px-4 py-4 font-bold transition-all ${cls}`}
              style={{ boxShadow: shadow }}
            >
              <span className="inline-flex items-center gap-3">
                <span
                  className={`grid place-items-center w-7 h-7 rounded-xl text-[11px] font-extrabold shrink-0 ${
                    revealed && isCorrect
                      ? "bg-jade text-white"
                      : revealed && isPicked
                        ? "bg-cinnabar text-white"
                        : "bg-muted/60 text-muted-foreground"
                  }`}
                  aria-hidden
                >
                  {idx + 1}
                </span>
                <span
                  className={
                    ex.kind === "cloze"
                      ? "font-hanzi text-2xl"
                      : "text-[15px] leading-snug"
                  }
                >
                  {c}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TypeCard({
  ex,
  value,
  onChange,
  onSubmit,
  revealed,
  tint,
}: {
  ex: TypeExercise;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  revealed: boolean;
  tint: (typeof TYPE_TINT)[ChallengeType];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Focus on every new exercise
  useEffect(() => {
    inputRef.current?.focus();
  }, [ex]);

  const guess = normalizePinyin(value);
  const isRight = revealed && guess === ex.answer;

  return (
    <div
      className="rounded-3xl border-2 bg-surface p-6 sm:p-8 relative overflow-hidden"
      style={{
        borderColor: tint.deep,
        boxShadow: `0 7px 15px -5px ${tint.deep}`,
      }}
    >
      <div className="mb-5 flex flex-col items-center text-center gap-3">
        <div
          className="font-hanzi text-[80px] sm:text-[104px] leading-[0.95] tracking-tight"
          style={{ fontWeight: 600 }}
        >
          {ex.prompt.hanzi}
        </div>
        <div className="text-sm text-muted-foreground">{ex.prompt.english}</div>
        <button
          type="button"
          onClick={() => speak(ex.prompt.hanzi)}
          aria-label="Listen"
          className="inline-flex items-center gap-2 h-9 px-3 rounded-full border-2 border-border bg-background text-xs font-bold text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden />
          Listen
        </button>
      </div>

      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-bold mb-2 text-center">
        Type the pinyin (no tone marks)
      </div>

      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          value={value}
          disabled={revealed}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder="e.g. anquan"
          className={`flex-1 h-14 px-5 rounded-2xl border-2 text-center text-xl font-extrabold tracking-[0.18em] tabular-nums bg-background focus-visible:outline-none transition-colors ${
            revealed
              ? isRight
                ? "border-jade text-jade-deep"
                : "border-cinnabar text-cinnabar-deep"
              : "border-border focus-visible:border-foreground/50"
          }`}
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={revealed || !value.trim()}
          className={`shrink-0 inline-flex items-center justify-center h-14 px-5 rounded-2xl text-sm font-extrabold ${tint.solid} text-white active:scale-[0.97] disabled:opacity-40 transition-all`}
          style={{ boxShadow: `0 6px 12px -4px ${tint.deep}` }}
        >
          Enter
        </button>
      </div>

      {revealed && !isRight && (
        <div className="mt-3 text-center text-sm text-cinnabar-deep">
          正确：<span className="font-extrabold"><TonedPinyin pinyin={ex.pretty} /></span>{" "}
          <span className="opacity-70">({ex.answer})</span>
        </div>
      )}
    </div>
  );
}

// ─── Done overlay ───────────────────────────────────────────────

function DoneOverlay({
  score,
  correct,
  wrong,
  maxCombo,
  rank,
  tint,
  onExit,
}: {
  score: number;
  correct: number;
  wrong: number;
  maxCombo: number;
  rank: 1 | 2 | 3 | 0;
  tint: (typeof TYPE_TINT)[ChallengeType];
  onExit: () => void;
}) {
  const medal = rank === 1 ? "金" : rank === 2 ? "银" : rank === 3 ? "铜" : "";
  const accuracy =
    correct + wrong === 0 ? 0 : Math.round((correct / (correct + wrong)) * 100);
  return (
    <Overlay>
      <div className="w-full max-w-md rounded-3xl border-2 bg-surface p-7 sm:p-9 fade-up text-center relative overflow-hidden"
        style={{
          borderColor: tint.deep,
          boxShadow: `0 8px 18px -6px ${tint.deep}, 0 20px 40px -16px rgba(0,0,0,0.2)`,
        }}
      >
        <span
          aria-hidden
          className="absolute -right-12 -top-12 w-48 h-48 rounded-full opacity-25 pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${tint.deep} 0%, transparent 70%)`,
          }}
        />
        {medal && (
          <div
            className="font-hanzi text-7xl mb-3 relative"
            style={{ color: tint.deep, fontWeight: 700 }}
            aria-hidden
          >
            {medal}
          </div>
        )}
        <div className={`text-[11px] uppercase tracking-[0.22em] ${tint.ink} font-bold mb-2 relative`}>
          {medalLabel(rank)}
        </div>
        <div className="text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums mb-4 relative">
          {score}
        </div>

        <div className="grid grid-cols-3 gap-2 mb-7 relative">
          <Stat label="Correct" value={correct} />
          <Stat label="Streak" value={maxCombo} />
          <Stat label="Accuracy" value={`${accuracy}%`} />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 relative">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-background border-2 border-border text-sm font-bold hover:border-foreground/30 transition-colors"
          >
            再来一局
          </button>
          <Link
            href="/challenge"
            className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-foreground text-background text-sm font-bold hover:brightness-110 active:scale-[0.97] transition-all"
            onClick={() => setTimeout(onExit, 50)}
          >
            完成 →
          </Link>
        </div>
      </div>
    </Overlay>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border bg-background px-3 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">
        {label}
      </div>
      <div className="text-xl font-extrabold tabular-nums leading-none">
        {value}
      </div>
    </div>
  );
}

// ─── Overlay portal ─────────────────────────────────────────────

function Overlay({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[120] grid place-items-center bg-background/95 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
      {children}
    </div>,
    document.body,
  );
}
