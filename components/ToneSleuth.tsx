"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import InkBuddy from "@/components/InkBuddy";
import {
  generatePuzzle,
  nextSeed,
  type Puzzle,
  type Char,
} from "@/lib/tone-sleuth";
import { readPlacement } from "@/lib/placement";
import { hapticTap, hapticSuccess, hapticError } from "@/lib/haptic";
import { recordPlayCompletion } from "@/lib/game-plays";
import { Search } from "lucide-react";

/**
 * Tone Sleuth — premium "signature game" rewrite.
 *
 * Three modes:
 *   intro       — cinematic title screen + Mò Mò with magnifying glass
 *   playing     — 5-puzzle case, atmospheric paper-night surface
 *   caseDone    — case summary with stats + "another case" CTA
 *
 * Visual identity (detective + ink-on-paper):
 *   - deep navy → cinnabar smoke gradient backdrop on the intro
 *   - paper-cream playing surface with red-ink "Mò Mò said:" header
 *   - InkBuddy with magnifying glass overlay (rendered alongside)
 *   - characters are "suspects" on a numbered line-up
 *   - correct tap → jade ink-splash + chime; wrong → cinnabar shake
 *
 * This is the template for the other two games next iteration —
 * intro / playing / done shape, all themed, all branded.
 */

const TONE_LABEL: Record<number, string> = {
  1: "1st · flat",
  2: "2nd · rising",
  3: "3rd · dipping",
  4: "4th · falling",
  5: "neutral",
};

/**
 * Short, learner-facing description of WHY each tone sounds the way it
 * does — added per user feedback that the game answers "which one"
 * without ever teaching "why". Shows under the verdict so each play
 * leaves a tiny lesson behind.
 */
const TONE_RULE: Record<number, { mnemonic: string; rule: string }> = {
  1: {
    mnemonic: "一    高而平",
    rule: "Hold the pitch high and steady — like singing one note (mā 妈).",
  },
  2: {
    mnemonic: "／    由低升高",
    rule: "Rise from middle to high — like asking a question (má 麻).",
  },
  3: {
    mnemonic: "∨    先降后升",
    rule: "Dip down then come back up — heaviest, slowest tone (mǎ 马).",
  },
  4: {
    mnemonic: "＼    由高降低",
    rule: "Sharp falling — like giving a firm order (mà 骂).",
  },
  5: {
    mnemonic: "·    轻而短",
    rule: "Light and quick — leans on the syllable before it (ma 吗).",
  },
};

const PUZZLES_PER_CASE = 5;
const STARTING_LIVES = 3;
const BEST_KEY = "ink.toneSleuth.best.v2";

async function playAudio(text: string): Promise<void> {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      const ct = res.headers.get("content-type") ?? "";
      if (ct.includes("application/json")) {
        const { url } = (await res.json()) as { url?: string };
        if (url) {
          const audio = new Audio(url);
          await audio.play();
          return;
        }
      } else if (ct.includes("audio/")) {
        const blob = await res.blob();
        const audio = new Audio(URL.createObjectURL(blob));
        await audio.play();
        return;
      }
    }
  } catch {
    /* fall through */
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }
}

type Mode = "intro" | "playing" | "caseDone";
type Stage = "guessing" | "revealed";

export default function ToneSleuth() {
  const [mode, setMode] = useState<Mode>("intro");
  const [hsk, setHsk] = useState(1);
  const [seed, setSeed] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>("guessing");
  const [pick, setPick] = useState<number | null>(null);
  const [caseIdx, setCaseIdx] = useState(0); // 0..PUZZLES_PER_CASE-1
  const [score, setScore] = useState({ right: 0 });
  const [combo, setCombo] = useState(0);
  const [bestComboCase, setBestComboCase] = useState(0);
  const [lives, setLives] = useState(STARTING_LIVES);
  const [best, setBest] = useState(0);
  const [splash, setSplash] = useState<{ id: number; ok: boolean } | null>(null);
  // User audit #5: "Tone Sleuth 真做听音模式". With the hanzi visible
  // the tone marks on the pinyin give the answer away — the game
  // tests reading, not listening. Earphone mode hides BOTH hanzi and
  // pinyin until reveal so the player has to ID the corrupted tone
  // from audio alone. Off by default so the regular case mode is
  // unchanged for existing players; toggled from the playing card.
  const [earOnly, setEarOnly] = useState(false);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    setHsk(readPlacement().unlocked);
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (raw) setBest(parseInt(raw, 10) || 0);
    } catch {}
  }, []);

  const puzzle = useMemo<Puzzle | null>(() => {
    if (seed === null) return null;
    return generatePuzzle(hsk, seed);
  }, [hsk, seed]);

  // Auto-play sentence when puzzle changes & we're playing
  useEffect(() => {
    if (!puzzle || mode !== "playing") return;
    setStage("guessing");
    setPick(null);
    const t = setTimeout(() => void playAudio(puzzle.trueSentence), 280);
    return () => clearTimeout(t);
  }, [puzzle, mode]);

  const startCase = () => {
    hapticTap();
    setMode("playing");
    setCaseIdx(0);
    setScore({ right: 0 });
    setCombo(0);
    setBestComboCase(0);
    setLives(STARTING_LIVES);
    setSeed(nextSeed());
    startedAtRef.current = Date.now();
  };

  const advance = () => {
    if (caseIdx + 1 >= PUZZLES_PER_CASE || lives <= 0) {
      // Case done
      const finalScore = score.right;
      if (finalScore > best) {
        setBest(finalScore);
        try {
          localStorage.setItem(BEST_KEY, String(finalScore));
        } catch {}
      }
      setMode("caseDone");
      // Pay the play-completion reward (capped daily). Was firing on
      // tile-tap before — now only when the case actually finishes.
      recordPlayCompletion("tone-sleuth");
    } else {
      setCaseIdx((i) => i + 1);
      setSeed(nextSeed());
    }
  };

  const reveal = (idx: number) => {
    if (!puzzle || stage === "revealed") return;
    setPick(idx);
    setStage("revealed");
    const correct = puzzle.chars[idx].corrupted;
    if (correct) {
      hapticSuccess();
      setScore((s) => ({ right: s.right + 1 }));
      setCombo((c) => {
        const next = c + 1;
        setBestComboCase((b) => Math.max(b, next));
        return next;
      });
      setSplash({ id: Date.now(), ok: true });
    } else {
      hapticError();
      setLives((l) => l - 1);
      setCombo(0);
      setSplash({ id: Date.now(), ok: false });
    }
  };

  // ─── INTRO ──────────────────────────────────────────────────────
  if (mode === "intro") {
    return <IntroScreen best={best} onBegin={startCase} />;
  }

  // ─── CASE DONE ──────────────────────────────────────────────────
  if (mode === "caseDone") {
    return (
      <CaseDoneScreen
        score={score.right}
        total={PUZZLES_PER_CASE}
        bestCombo={bestComboCase}
        elapsedSec={Math.round((Date.now() - startedAtRef.current) / 1000)}
        livesRemaining={lives}
        newBest={score.right === best && best > 0}
        onAnother={startCase}
        onIntro={() => setMode("intro")}
      />
    );
  }

  // ─── PLAYING ───────────────────────────────────────────────────
  if (!puzzle) {
    return (
      <div className="grid place-items-center py-16">
        <div className="text-muted-foreground text-sm">Loading…</div>
      </div>
    );
  }

  const correctIdx = puzzle.chars.findIndex((c) => c.corrupted);
  const corrupted = puzzle.chars[correctIdx];

  return (
    <div
      className="relative -mx-4 sm:-mx-6 px-4 sm:px-6 pb-6 pt-2 rounded-3xl overflow-hidden"
      style={{
        background:
          "radial-gradient(120% 90% at 50% -20%, color-mix(in oklab, var(--cinnabar) 18%, transparent) 0%, transparent 40%), linear-gradient(180deg, #faf6ec 0%, #f4ecd6 100%)",
      }}
    >
      {/* Watermark "案" character in the background */}
      <span
        aria-hidden
        className="absolute pointer-events-none select-none"
        style={{
          fontFamily: "MaShanZheng, var(--font-hanzi-script), serif",
          fontSize: "clamp(180px, 50vw, 320px)",
          color: "rgba(13,17,36,0.04)",
          right: "-8%",
          top: "30%",
          letterSpacing: "-0.06em",
          lineHeight: 0.7,
        }}
      >
        案
      </span>

      {/* Top status row — case progress + lives + streak */}
      <div className="relative flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span
            className="text-[10px] uppercase tracking-[0.22em] font-extrabold px-2.5 py-1 rounded-full text-white"
            style={{ background: "var(--cinnabar-deep)" }}
          >
            Case {caseIdx + 1} / {PUZZLES_PER_CASE}
          </span>
          <Lives count={lives} />
        </div>
        {combo >= 2 && (
          <span
            key={combo}
            className="spring inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[11px] font-extrabold tabular-nums text-white"
            style={{
              background: "var(--breeze)",
              boxShadow: "0 4px 14px -5px var(--breeze-deep)",
            }}
          >
            🔥 {combo}
          </span>
        )}
      </div>

      {/* Mò Mò card — sentence + replay */}
      <div
        className="relative rounded-3xl bg-surface px-5 py-6 mb-5"
        style={{
          border: "1px solid var(--border)",
          boxShadow:
            "0 14px 32px -16px rgba(13,17,36,0.18), 0 4px 10px -4px rgba(13,17,36,0.08)",
        }}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          {/* "Mò Mò said" eyebrow + "One pinyin is wrong…" italic both
              removed per user — useless gray copy, the mascot + Replay
              button on the right already convey "someone is speaking,
              tap to hear again". */}
          <div />
          <div className="relative">
            <InkBuddy
              size={56}
              mood={
                stage === "revealed" && pick !== null && puzzle.chars[pick].corrupted
                  ? "happy"
                  : "playful"
              }
              tint="var(--cinnabar)"
            />
            <span
              aria-hidden
              className="absolute -bottom-1 -right-1 grid place-items-center rounded-full"
              style={{
                width: 24,
                height: 24,
                background: "var(--surface)",
                border: "1.5px solid var(--cinnabar)",
                color: "var(--cinnabar-deep)",
              }}
            >
              <Search className="w-3 h-3" strokeWidth={3} aria-hidden />
            </span>
          </div>
        </div>

        {/* Sentence — characters as suspects */}
        <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-4">
          {puzzle.chars.map((c, i) => (
            <Suspect
              key={i}
              char={c}
              picked={pick === i}
              revealed={stage === "revealed"}
              isCulprit={i === correctIdx}
              onPick={() => reveal(i)}
              hideChar={earOnly}
            />
          ))}
        </div>

        <div className="flex justify-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => void playAudio(puzzle.trueSentence)}
            className="press inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
            ↻ Replay audio
          </button>
          {/* Ear-only mode toggle (audit #5). Eye icon flips to ear when
              characters are hidden — visual hint that you're now
              relying on hearing. */}
          <button
            type="button"
            onClick={() => setEarOnly((v) => !v)}
            className="press inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-extrabold transition-colors"
            style={{
              background: earOnly ? "var(--breeze-deep)" : "transparent",
              color: earOnly ? "#fff" : "var(--breeze-deep)",
              border: earOnly
                ? "1px solid var(--breeze-deep)"
                : "1.5px dashed color-mix(in srgb, var(--breeze-deep) 50%, transparent)",
            }}
            aria-pressed={earOnly}
          >
            {earOnly ? "👂 Ear-only on" : "👂 Ear-only"}
          </button>
        </div>
      </div>

      {/* Reveal card */}
      {stage === "revealed" && pick !== null && (
        <RevealCard
          chosen={puzzle.chars[pick]}
          corrupted={corrupted}
          correct={pick === correctIdx}
          onNext={advance}
        />
      )}

      {/* Ink splash burst on right/wrong */}
      {splash && (
        <SplashBurst
          key={splash.id}
          color={splash.ok ? "var(--jade)" : "var(--cinnabar)"}
        />
      )}
    </div>
  );
}

/* ─── Intro Screen ─────────────────────────────────────────────── */

function IntroScreen({ best, onBegin }: { best: number; onBegin: () => void }) {
  return (
    <div
      className="relative rounded-3xl text-white -mx-4 sm:-mx-6 px-6 sm:px-8 pt-12 pb-8 overflow-hidden"
      style={{
        background:
          "radial-gradient(120% 80% at 50% 0%, color-mix(in oklab, var(--cinnabar) 38%, transparent) 0%, transparent 55%), linear-gradient(160deg, #1b2240 0%, #2a1830 60%, #0d1124 100%)",
        boxShadow: "0 18px 44px -16px rgba(13,17,36,0.6)",
        minHeight: 460,
      }}
    >
      {/* Backdrop watermark glyph */}
      <span
        aria-hidden
        className="absolute pointer-events-none select-none"
        style={{
          fontFamily: "MaShanZheng, var(--font-hanzi-script), serif",
          fontSize: "clamp(200px, 60vw, 380px)",
          color: "rgba(232, 154, 60, 0.06)",
          right: "-8%",
          top: "-10%",
          letterSpacing: "-0.06em",
          lineHeight: 0.7,
        }}
      >
        声
      </span>

      <div className="relative flex flex-col items-center text-center">
        <div className="relative mb-4">
          <InkBuddy size={120} mood="playful" tint="var(--cinnabar)" />
          <span
            aria-hidden
            className="absolute -bottom-1 -right-2 grid place-items-center rounded-full"
            style={{
              width: 44,
              height: 44,
              background: "white",
              border: "3px solid var(--cinnabar)",
              boxShadow: "0 6px 14px -4px rgba(0,0,0,0.4)",
              color: "var(--cinnabar-deep)",
            }}
          >
            <Search className="w-5 h-5" strokeWidth={3} aria-hidden />
          </span>
        </div>

        <div
          className="font-hanzi mb-1"
          style={{
            fontFamily: "MaShanZheng, var(--font-hanzi-script), serif",
            fontSize: 52,
            fontWeight: 400,
            lineHeight: 1,
            color: "var(--cinnabar)",
            textShadow: "0 6px 0 rgba(0,0,0,0.25)",
            letterSpacing: "-0.04em",
          }}
        >
          声调侦探
        </div>
        <h1
          className="text-[36px] font-extrabold tracking-tight mb-6"
          style={{ letterSpacing: "-0.02em" }}
        >
          Tone Sleuth
        </h1>
        {/* Intro blurb stripped — title alone per user. */}

        {/* Best record card */}
        <div
          className="rounded-2xl px-5 py-3 mb-6 inline-flex items-center gap-3"
          style={{
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.18)",
          }}
        >
          <span className="text-[10px] uppercase tracking-[0.22em] text-white/55 font-bold">
            Best
          </span>
          <span className="text-2xl font-extrabold tabular-nums">
            {best} / {PUZZLES_PER_CASE}
          </span>
        </div>

        <button
          type="button"
          onClick={onBegin}
          className="press inline-flex items-center justify-center h-14 px-8 rounded-full text-foreground text-base font-extrabold tracking-tight"
          style={{
            background: "white",
            boxShadow: "0 5px 0 rgba(0,0,0,0.4)",
          }}
        >
          Begin investigation →
        </button>

        {/* Ear-only mode entry — added per user request "Tone Sleuth
            没有听音模式". The pure ear-training game (hear syllable
            → pick 1/2/3/4 tone) already exists at /practice/pinyin
            via the ToneDrill component; here we just surface it as
            an alternative game path so the Sleuth player can opt
            into harder ear-only training without leaving the game
            section's mental model. */}
        <a
          href="/practice/pinyin"
          className="press mt-3 inline-flex items-center gap-2 h-10 px-5 rounded-full text-[13px] font-extrabold tracking-tight transition-colors"
          style={{
            background: "transparent",
            color: "rgba(255,255,255,0.9)",
            border: "1.5px solid rgba(255,255,255,0.28)",
          }}
        >
          <span aria-hidden style={{ fontSize: 14 }}>🔊</span>
          Ear-only mode (no pinyin)
        </a>
      </div>
    </div>
  );
}

/* ─── Case Done Screen ─────────────────────────────────────────── */

function CaseDoneScreen({
  score,
  total,
  bestCombo,
  elapsedSec,
  livesRemaining,
  newBest,
  onAnother,
  onIntro,
}: {
  score: number;
  total: number;
  bestCombo: number;
  elapsedSec: number;
  livesRemaining: number;
  newBest: boolean;
  onAnother: () => void;
  onIntro: () => void;
}) {
  const acc = total === 0 ? 0 : Math.round((score / total) * 100);
  const verdict =
    acc >= 80 ? "Case closed." : acc >= 50 ? "Half-cracked." : "Cold case.";

  return (
    <div
      className="relative rounded-3xl -mx-4 sm:-mx-6 px-6 sm:px-8 py-10 text-center overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 50% 0%, color-mix(in oklab, var(--jade) 20%, transparent) 0%, transparent 50%), linear-gradient(180deg, #faf6ec 0%, #efe7d2 100%)",
        boxShadow: "0 14px 32px -16px rgba(13,17,36,0.18)",
      }}
    >
      <div className="mb-4 flex justify-center">
        <InkBuddy size={96} mood={acc >= 50 ? "happy" : "thinking"} tint="var(--cinnabar)" />
      </div>
      {newBest && (
        <div className="text-[10px] uppercase tracking-[0.32em] font-extrabold text-apricot-deep mb-1">
          ★ New record
        </div>
      )}
      <h2 className="text-3xl font-extrabold tracking-tight mb-2">{verdict}</h2>
      <div
        className="text-5xl font-extrabold tabular-nums mb-1"
        style={{ color: "var(--cinnabar-deep)" }}
      >
        {score}
        <span className="text-2xl text-muted-foreground"> / {total}</span>
      </div>
      <div className="text-sm text-muted-foreground mb-6">
        {acc}% accuracy · {bestCombo} streak · {elapsedSec}s
      </div>

      <div className="grid grid-cols-2 gap-2 max-w-xs mx-auto">
        <button
          type="button"
          onClick={onIntro}
          className="press h-12 rounded-full bg-background text-sm font-bold"
          style={{ border: "2px solid var(--border)" }}
        >
          Title screen
        </button>
        <button
          type="button"
          onClick={onAnother}
          className="press h-12 rounded-full text-white text-sm font-extrabold"
          style={{
            background: "var(--cinnabar)",
            boxShadow: "0 5px 0 var(--cinnabar-deep)",
          }}
        >
          Another case →
        </button>
      </div>

      {livesRemaining === 0 && (
        <div className="text-[11px] text-muted-foreground italic mt-4">
          Three wrong calls and Mò Mò closes the file.
        </div>
      )}
    </div>
  );
}

/* ─── Suspect (character chip) ─────────────────────────────────── */

function Suspect({
  char,
  picked,
  revealed,
  isCulprit,
  onPick,
  hideChar = false,
}: {
  char: Char;
  picked: boolean;
  revealed: boolean;
  isCulprit: boolean;
  onPick: () => void;
  /** Ear-only mode (audit #5). When true, hide hanzi + pinyin until
   *  the round is revealed, forcing the user to ID the tone purely by
   *  what they heard. */
  hideChar?: boolean;
}) {
  const showTrueTone = revealed && isCulprit;
  const concealed = hideChar && !revealed;

  let bg = "var(--background)";
  let border = "2px solid var(--border)";
  let shadow = "none";
  if (revealed) {
    if (isCulprit) {
      bg = "var(--jade-soft)";
      border = "2px solid var(--jade)";
      shadow = "0 0 0 4px color-mix(in oklab, var(--jade) 25%, transparent)";
    } else if (picked) {
      bg = "var(--cinnabar-soft)";
      border = "2px solid var(--cinnabar)";
    }
  }

  return (
    <button
      type="button"
      onClick={onPick}
      disabled={revealed}
      className={`group rounded-2xl px-3 py-3 transition-all disabled:cursor-default ${
        revealed && !isCulprit && !picked ? "opacity-50" : ""
      } ${
        revealed && picked && !isCulprit ? "wd-shake" : ""
      }`}
      style={{
        background: bg,
        border,
        boxShadow: shadow,
        minWidth: 64,
      }}
    >
      <div
        className="font-hanzi text-4xl sm:text-5xl leading-none mb-1"
        style={{
          fontWeight: 600,
          color: concealed ? "transparent" : "var(--foreground)",
          textShadow: concealed
            ? "0 0 22px color-mix(in srgb, var(--foreground) 35%, transparent)"
            : "none",
          letterSpacing: concealed ? "-0.05em" : "normal",
        }}
      >
        {concealed ? "？" : char.hanzi}
      </div>
      <div
        className="text-xs tabular-nums font-semibold"
        style={{
          color: concealed
            ? "transparent"
            : revealed && isCulprit
              ? "var(--cinnabar-deep)"
              : "var(--muted-foreground)",
          textDecoration: revealed && isCulprit ? "line-through" : "none",
          letterSpacing: concealed ? "0.4em" : "normal",
        }}
      >
        {concealed ? "···" : char.pinyin}
      </div>
      {showTrueTone && (
        <div
          className="text-[10px] uppercase tracking-[0.18em] font-extrabold mt-1"
          style={{ color: "var(--jade-deep)" }}
        >
          {char.truePinyin}
        </div>
      )}
    </button>
  );
}

/* ─── Reveal card ──────────────────────────────────────────────── */

function RevealCard({
  chosen,
  corrupted,
  correct,
  onNext,
}: {
  chosen: Char;
  corrupted: Char;
  correct: boolean;
  onNext: () => void;
}) {
  const headline = correct
    ? "Caught it."
    : chosen.hanzi === corrupted.hanzi
      ? "So close."
      : "Mò Mò got you.";

  return (
    <div
      className="rounded-3xl p-5 fade-in"
      style={{
        background: correct
          ? "color-mix(in oklab, var(--jade) 12%, var(--surface))"
          : "color-mix(in oklab, var(--cinnabar) 10%, var(--surface))",
        border: `1px solid ${correct ? "var(--jade)" : "var(--cinnabar)"}`,
      }}
    >
      <div
        className="text-[10px] uppercase tracking-[0.28em] font-extrabold mb-1"
        style={{ color: correct ? "var(--jade-deep)" : "var(--cinnabar-deep)" }}
      >
        {correct ? "Correct" : "Not this time"}
      </div>
      <div className="text-xl font-extrabold tracking-tight mb-3">
        {headline}
      </div>

      <div className="text-sm leading-relaxed mb-3">
        <span
          className="font-hanzi text-2xl align-middle mr-2"
          style={{ fontWeight: 600 }}
        >
          {corrupted.hanzi}
        </span>
        <span className="line-through text-muted-foreground tabular-nums">
          {corrupted.pinyin}
        </span>
        <span className="mx-2 text-muted-foreground">→</span>
        <span className="text-foreground font-semibold tabular-nums">
          {corrupted.truePinyin}
        </span>
        <span className="ml-2 text-[11px] uppercase tracking-[0.18em] font-bold text-jade-deep">
          {TONE_LABEL[corrupted.trueTone]}
        </span>
      </div>

      {/* "Why this tone" mini-lesson. Always shows — the learner gets a
          rule of thumb every round, whether they were right or wrong.
          Box leans on the verdict colour so it reads as part of the
          same panel, not a stray callout. */}
      {TONE_RULE[corrupted.trueTone] && (
        <div
          className="rounded-2xl px-3.5 py-3 mb-4 flex items-start gap-3"
          style={{
            background: "color-mix(in oklab, var(--background) 60%, var(--surface))",
            border: "1px solid var(--border)",
          }}
        >
          <div
            className="font-hanzi shrink-0 text-center"
            style={{
              fontSize: 24,
              fontWeight: 700,
              minWidth: 44,
              color: "var(--foreground)",
              lineHeight: 1.1,
            }}
          >
            {TONE_RULE[corrupted.trueTone].mnemonic}
          </div>
          <div className="text-[12px] leading-relaxed text-foreground/85">
            {TONE_RULE[corrupted.trueTone].rule}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onNext}
        className="press w-full h-12 rounded-full text-white text-sm font-extrabold tracking-tight"
        style={{
          background: "var(--foreground)",
          boxShadow: "0 5px 0 color-mix(in oklab, black 25%, var(--foreground))",
        }}
      >
        Next →
      </button>
    </div>
  );
}

/* ─── Lives indicator ──────────────────────────────────────────── */

function Lives({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {Array.from({ length: STARTING_LIVES }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          style={{
            width: 10,
            height: 10,
            borderRadius: 999,
            background:
              i < count ? "var(--cinnabar)" : "rgba(13,17,36,0.12)",
            boxShadow:
              i < count
                ? "0 0 8px color-mix(in oklab, var(--cinnabar) 60%, transparent)"
                : "none",
            transition: "background 200ms ease-out",
          }}
        />
      ))}
    </span>
  );
}

/* ─── Splash burst (visible briefly on right/wrong) ─────────────── */

function SplashBurst({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="absolute inset-0 grid place-items-center pointer-events-none"
      style={{ zIndex: 5 }}
    >
      <span
        style={{
          width: 80,
          height: 80,
          borderRadius: "50%",
          background: color,
          opacity: 0.4,
          animation: "ts-splash 540ms ease-out forwards",
        }}
      />
      <style jsx>{`
        @keyframes ts-splash {
          0% {
            transform: scale(0);
            opacity: 0.55;
          }
          100% {
            transform: scale(8);
            opacity: 0;
          }
        }
      `}</style>
    </span>
  );
}
