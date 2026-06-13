"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Sheet from "@/components/ui/Sheet";
import { Volume2 } from "lucide-react";
import type { Lesson, Word } from "@/lib/curriculum";
import { buildLessonSession, type Exercise } from "@/lib/lesson-session";
import { rateWord, setLessonProgress, setQuizResult, logMistake, lessonMastery, mistakeList } from "@/lib/progress";
import { findWord } from "@/lib/all-words";
import { recordActivity } from "@/lib/streak";
import { creditLessonCompletion, type LessonRewardResult } from "@/lib/wallet";
import { markLessonToday } from "@/lib/notifications";
import { speak } from "@/lib/speak";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import TapHanzi from "@/components/TapHanzi";
import ConfettiBurst from "@/components/ConfettiBurst";
import TraceExercise from "@/components/exercises/TraceExercise";
import { hapticTap, hapticSuccess, hapticError, hapticTriumph } from "@/lib/haptic";
import { soundCorrect, soundWrong, soundCombo, soundComplete, soundTap } from "@/lib/sound";

// Lesson phase machine. The new "intro" splash sits in front of the
// first question — user explicitly asked for a Duolingo-style "double
// check" beat before answering starts ("不要一点进去就直接开始了, 你要
// 像做题一样先这样 double check 一下"). The intro screen also doubles
// as the "you've already done this — want to review?" prompt for
// already-completed lessons.
type Phase = "intro" | "playing" | "done";

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="tracking-wide">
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

export default function LessonSession({
  grade,
  lesson,
  nextHref,
}: {
  grade: number;
  lesson: Lesson;
  nextHref?: string;
}) {
  const router = useRouter();
  // Mistake-Bank warm-ups — read in an effect (localStorage is
  // client-only; reading during render would desync SSR HTML from the
  // client and trip hydration). The lesson opens on the intro splash,
  // so swapping the exercise list right after mount is invisible: the
  // user can't have started answering yet.
  const [reviewWords, setReviewWords] = useState<Word[]>([]);
  useEffect(() => {
    try {
      setReviewWords(
        mistakeList()
          .map((m) => findWord(m.hanzi))
          .filter((w): w is Word => !!w)
          .slice(0, 2),
      );
    } catch {}
  }, [lesson.id]);
  const exercises = useMemo(
    () => buildLessonSession(lesson.words, reviewWords),
    [lesson.id, lesson.words, reviewWords],
  );

  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  // Duolingo's "Wait, don't go!" dialog. Tapping the ✕ in the middle of
  // a lesson pops a confirm — leaving the page wipes the streak of
  // answers for this session.
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  const reallyGoBack = () => {
    // Defensive: clear any scroll lock that QuitConfirm / LessonIntro
    // / etc. may have left on body. React's concurrent unmount races
    // the router; if the destination page paints before our cleanup
    // runs, the user sees /today with body.style.overflow="hidden"
    // and can't scroll → reads as "卡死".
    try { document.body.style.overflow = ""; } catch {}
    // Prefer in-tab history (returns to whichever screen launched the lesson —
    // /today, /words browse, deep link from a notification, etc.). When no
    // history exists (direct URL load), fall back to /today — the home tree
    // — NOT /grade/<n>, which a user perceives as "some unfamiliar word
    // list" (their words: "传送到一个完全陌生的地方"). /today is always
    // the recognizable home.
    if (typeof window !== "undefined" && window.history.length > 2) {
      router.back();
    } else {
      router.push("/today");
    }
  };
  const goBack = () => {
    // ALWAYS confirm. User's correction: "多邻国不管你要干什么，几乎
    // 都是有确认键的". The earlier "skip confirm when no progress yet"
    // optimization was wrong — Duolingo confirms on every exit, even
    // a single tap by accident on the ✕ during question 1. Symmetry
    // is the point: every irreversible action gets a "wait, don't go!"
    // beat. Tap → confirm → quit / stay.
    setShowQuitConfirm(true);
  };
  // Trace exercises don't use `picked` (there's no choice index — the user
  // either drew the strokes well enough or didn't). `traceResult` carries
  // the pass/fail back from <TraceExercise>'s onComplete so the rest of
  // the lesson shell (FeedbackBar, isRight, scoring) can stay uniform.
  const [traceResult, setTraceResult] = useState<boolean | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shake, setShake] = useState(false);
  const [phase, setPhase] = useState<Phase>("intro");
  // Snapshot at mount — does the user already have this lesson done?
  // Drives the intro splash copy/CTAs (review vs. start).
  const [wasComplete] = useState(() => {
    try {
      return lessonMastery(lesson.words, `${grade}/${lesson.id}`).complete;
    } catch {
      return false;
    }
  });
  const [kbReady, setKbReady] = useState(false);
  const startedAt = useRef(Date.now());
  const persisted = useRef(false);
  // Lesson-completion coin reward. Captured the first time the
  // persist effect fires after phase flips to "done" so the DoneView
  // can show the exact earned amount + first-time bonus copy. Stored
  // in state (not a ref) because DoneView needs to react when the
  // value lands.
  const [reward, setReward] = useState<LessonRewardResult | null>(null);

  // 300ms grace period — avoid stray keys triggering answers on fresh navigation
  useEffect(() => {
    const id = window.setTimeout(() => setKbReady(true), 300);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (phase !== "done" || persisted.current) return;
    persisted.current = true;
    // Suppress the global +N coin toast for THIS done flip — the
    // DoneView already shows a dedicated CoinRewardBurst chip and
    // we don't want a competing chip floating above. Cleared after
    // a generous window so any later in-app earns work normally.
    if (typeof window !== "undefined") {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).__inkSuppressCoinToast = true;
        window.setTimeout(() => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).__inkSuppressCoinToast = false;
        }, 4000);
      } catch {}
    }
    for (const w of lesson.words) rateWord(w.hanzi, "good");
    setLessonProgress(grade, lesson.id, exercises.length, exercises.length);
    setQuizResult(
      `${grade}/${lesson.id}`,
      Math.round((correctCount / exercises.length) * 100),
      true,
    );
    // Light up the streak — finishing a lesson counts as today's
    // study activity. Multiple lessons same day = same streak day.
    recordActivity();
    // Tell the streak-reminder heartbeat the user practiced today —
    // suppresses the "your streak is at risk" notification that would
    // otherwise fire at 19:00.
    markLessonToday();
    // Tick the Daily Quest "lesson" box (idempotent).
    void import("@/lib/daily-quest").then((m) => m.markQuest("lesson"));
    // Award lesson-completion coins. Idempotent inside the wallet
    // module: first clear earns 10-20 (accuracy-scaled), replays
    // earn 2 once per day per lesson. Result lives in component
    // state so DoneView can display the breakdown.
    setReward(
      creditLessonCompletion(
        `${grade}/${lesson.id}`,
        correctCount,
        exercises.length,
      ),
    );
  }, [phase, grade, lesson.id, lesson.words, exercises.length, correctCount]);

  const ex = exercises[i];

  const advance = () => {
    if (i + 1 >= exercises.length) {
      setPhase("done");
    } else {
      setI(i + 1);
      setPicked(null);
      setRevealed(false);
      setTraceResult(null);
    }
  };

  // Shared scoring path used by both MCQ check() and trace onComplete.
  // Keeps the combo/sound/haptic/mistake-log logic in one place so new
  // exercise kinds only need to call this with their pass/fail verdict
  // and the word being tested.
  const applyScore = (passed: boolean, word: Word) => {
    setRevealed(true);
    if (passed) {
      // Review words live in the Mistake Bank until RECOVERY_TARGET
      // consecutive correct answers. A correct in-lesson review counts
      // toward graduation — without this, the warm-up question would
      // be cosmetic and the word would haunt every future lesson.
      if (ex?.review) {
        try { rateWord(word.hanzi, "good"); } catch {}
      }
      setCorrectCount((c) => c + 1);
      setCombo((c) => {
        const next = c + 1;
        if (next >= 5 && next % 5 === 0) {
          hapticTriumph();
          soundCombo();
        } else {
          hapticSuccess();
          soundCorrect();
        }
        return next;
      });
    } else {
      setCombo(0);
      logMistake(word.hanzi);
      setShake(true);
      hapticError();
      soundWrong();
      setTimeout(() => setShake(false), 380);
    }
  };

  // Two-step Duolingo flow restored per user request ("跟它做一模一样的
  // 布局好了, 因为它那个布局确实会简洁一点"). Step 1: tap a choice →
  // it just *highlights*, no scoring yet. Step 2: press the big CHECK
  // button at the bottom → commits, scores, plays the juice. The Check
  // button is the universal next action; once picked it lights up jade,
  // and the user always knows what to tap next.
  const choose = (idx: number) => {
    if (revealed || !ex || ex.kind === "trace") return;
    setPicked(idx);
    hapticTap();
    // No applyScore here — wait for explicit Check.
  };

  // Commit the picked choice. Wired to the big CHECK button at the
  // bottom of the screen AND to the Enter/Space keyboard shortcut.
  const check = () => {
    if (!ex || ex.kind === "trace") return;
    if (picked === null || revealed) return;
    applyScore(picked === ex.answerIdx, ex.word);
  };

  // Called by <TraceExercise> when hanzi-writer's quiz reports completion
  // (pass = mistakes < threshold) or the user taps Skip (treated as fail).
  const onTraceFinish = (passed: boolean) => {
    if (!ex || ex.kind !== "trace" || revealed) return;
    setTraceResult(passed);
    applyScore(passed, ex.word);
  };

  // Keyboard: 1-4 select, Enter/Space = CHECK (then CONTINUE).
  // Trace exercises ignore number keys (no choice grid) and Enter (the
  // user has to physically draw the strokes — no shortcut for that).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!kbReady || phase !== "playing" || !ex) return;
      // Held-down Enter auto-repeats ~30×/s — without this guard it
      // machine-guns CHECK → CONTINUE → CHECK across questions faster
      // than the UI can paint, and the user "answers" questions they
      // never saw. One physical keypress = one action.
      if (e.repeat) return;
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || t?.isContentEditable) return;
      if (e.key === "Enter" || e.key === " ") {
        if (ex.kind === "trace" && !revealed) return; // no shortcut
        e.preventDefault();
        if (revealed) advance();
        else if (picked !== null) check();
        return;
      }
      if (ex.kind === "trace") return;
      const n = Number(e.key);
      if (n >= 1 && n <= ex.choices.length && !revealed) {
        choose(n - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, ex, picked, revealed, i, kbReady]);

  if (exercises.length === 0) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-8 text-center">
        <p className="text-muted-foreground">This lesson has no words yet.</p>
      </div>
    );
  }

  const elapsedSec = Math.round((Date.now() - startedAt.current) / 1000);

  if (phase === "done") {
    return (
      <DoneView
        grade={grade}
        lesson={lesson}
        correct={correctCount}
        total={exercises.length}
        elapsedSec={elapsedSec}
        nextHref={nextHref}
        reward={reward}
      />
    );
  }

  // Intro splash — Duolingo's "ready?" beat before any question. Copy
  // and CTA flip based on whether this lesson is already mastered:
  //   - fresh:   "Lesson — N questions · ~M min" + "Start"
  //   - replay:  "你已经完成过 — 复习一下吗？" + "Review" (orange)
  if (phase === "intro") {
    const start = () => {
      // Reset the per-session timer so the "Time: 32s" on the done
      // screen reflects the actual play time, not the intro dwell.
      startedAt.current = Date.now();
      setPhase("playing");
    };
    // Rough time estimate — ~25s per exercise (read prompt + pick).
    const minutes = Math.max(1, Math.round((exercises.length * 25) / 60));
    return (
      <LessonIntro
        lesson={lesson}
        questionCount={exercises.length}
        minutes={minutes}
        wasComplete={wasComplete}
        onStart={start}
        onCancel={reallyGoBack}
      />
    );
  }

  // Defensive guard — if `ex` is undefined (i out of bounds during a
  // phase transition, lesson data missing), render nothing rather
  // than crash the whole route with "Application error". User
  // reported lesson pages 404'ing — most likely a runtime crash
  // because of an undefined access here.
  if (!ex) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-8 text-center fade-up">
        <p className="text-muted-foreground">Loading lesson…</p>
      </div>
    );
  }

  const progressPct = ((i + (revealed ? 1 : 0)) / exercises.length) * 100;
  // isRight derivation by kind: MCQs compare picked vs answerIdx; trace
  // uses the pass/fail verdict that hanzi-writer reported via onComplete.
  const isRight =
    revealed &&
    (ex.kind === "trace" ? traceResult === true : picked === ex.answerIdx);

  return (
    // min-h-screen + flex column so the answer card can grow to fill
    // the vertical gap between the sticky top bar and the FeedbackBar
    // / safe-area. Was rendering tight at the top with ~30% empty
    // page below it ("页面还是有点空").
    <div className="fade-in flex flex-col min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))]">
      {/* Sticky top bar: quit · progress · combo. */}
      <div
        className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm -mx-6 px-6 pb-2 mb-3"
        // Push the progress bar BELOW the Dynamic Island / notch.
        // Without this, the bar sits at y=0 of the viewport and the
        // notch swallows ~30px of it on iPhone 14 Pro+ in PWA mode.
        style={{ paddingTop: "calc(env(safe-area-inset-top, 6px) + 6px)" }}
      >
        <div className="flex items-center gap-3">
          {/* Bigger Back pill per user "make the back button in the
              lesson bigger". h-8 → h-10, font 12 → 14, padding +20%.
              Same cinnabar 3D ledge style, just sized up so the tap
              target reads as a proper primary affordance instead of
              a chip. */}
          <button
            type="button"
            onClick={goBack}
            className="press inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full text-white text-[14px] font-extrabold tracking-tight shrink-0"
            style={{
              background: "var(--cinnabar)",
              boxShadow: "0 4px 0 var(--cinnabar-deep)",
            }}
            aria-label="Back"
            title="Back"
          >
            <span aria-hidden style={{ fontSize: 15, lineHeight: 1 }}>←</span>
            Back
          </button>
          <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-jade transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {combo >= 2 ? (
            <div
              key={combo}
              className="spring flex items-center gap-1 px-2 h-8 rounded-full bg-cinnabar-soft/60 text-cinnabar-deep text-[13px] font-extrabold tabular-nums"
              aria-label={`${combo} in a row`}
            >
              <span aria-hidden className="font-hanzi">连</span>
              <span>{combo}</span>
            </div>
          ) : (
            <div className="text-[11px] text-muted-foreground tabular-nums font-semibold w-10 text-right">
              {i + 1}/{exercises.length}
            </div>
          )}
        </div>
      </div>

      {/* flex-1 = grow to fill the empty middle. Card wrapper now
          BORDERLESS per user request ("没有边框的设计能不能把所有有
          边框的也改成那样子") — content sits on the paper directly,
          no caged-in feel. Padding kept for breathing room. Shake
          animation still applies. */}
      <div className={`flex-1 flex flex-col justify-center px-2 ${shake ? "shake" : ""}`}>
        {ex.kind === "trace" ? (
          <TraceExercise
            word={ex.word}
            targetChar={ex.targetChar}
            onComplete={onTraceFinish}
          />
        ) : (
          <ExerciseView
            ex={ex}
            picked={picked}
            revealed={revealed}
            shake={false /* parent owns the shake now */}
            onPick={choose}
          />
        )}
      </div>

      {/* Spacer reserves room ONLY for the post-reveal FeedbackBar,
          which is fixed at the bottom. Pre-reveal there's no fixed bar
          (tap = commit now), so no clearance needed and the page stays
          fully in-viewport. */}
      {/* Clearance for the FeedbackBar (~80px tall now after the
          one-row trim). Used to be 96/112 — too generous after the
          drawer slimmed down. Keeps the bottom answer choice from
          being eaten by the bar on small phones. */}
      {/* Spacer reserves room for the fixed bottom CTA — either the
          CHECK button (pre-reveal) or the FeedbackBar (post-reveal).
          Both have similar heights; one spacer covers both phases. */}
      {ex.kind !== "trace" && <div className="h-24 sm:h-28" />}

      {/* Duolingo bottom CTA layer. Two states:
          - PRE-REVEAL (MCQ kinds only): fat full-width CHECK button.
            Gray + disabled until a choice is picked, jade with hard
            ledge once ready. Tap → commits via `check()` above.
          - POST-REVEAL: FeedbackBar drawer slides up with the result
            and a Continue button.
          Trace exercises self-complete via hanzi-writer's callback;
          they don't use this layer at all. */}
      {ex.kind !== "trace" && !revealed && (
        <div
          className="fixed left-0 right-0 bottom-0 z-40 px-3 sm:px-4 pointer-events-none"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
        >
          <div className="mx-auto max-w-2xl pointer-events-auto">
            <button
              type="button"
              onClick={() => { hapticTap(); check(); }}
              disabled={picked === null}
              className={
                picked === null
                  ? "btn-duo btn-duo-ghost"
                  : "btn-duo btn-duo-jade"
              }
            >
              {picked === null ? "Pick an answer" : "Check"}
            </button>
          </div>
        </div>
      )}
      {revealed && (
        <FeedbackBar
          isRight={isRight}
          correctWord={ex.word}
          pickedWord={
            ex.kind !== "trace" && picked !== null ? ex.choiceWords[picked] : null
          }
          onContinue={advance}
        />
      )}

      {/* Quit confirmation — Duolingo-style "Wait, don't go!" sheet.
          Slides over the whole lesson when the user taps ✕ mid-session
          so a stray tap doesn't blow away their answers. Stay → close
          the sheet. Quit → close sheet first (so body.style.overflow
          cleanup runs cleanly BEFORE navigation), then reallyGoBack().
          Without the explicit close, React's concurrent unmount races
          the router and sometimes leaves body.style.overflow="hidden"
          on the destination page → user feels it as "卡死" since /today
          can't scroll. */}
      {showQuitConfirm && (
        <QuitConfirm
          onStay={() => setShowQuitConfirm(false)}
          onQuit={() => {
            // Belt + suspenders: reset overflow BEFORE we trigger nav.
            try { document.body.style.overflow = ""; } catch {}
            setShowQuitConfirm(false);
            reallyGoBack();
          }}
        />
      )}
    </div>
  );
}

function QuitConfirm({
  onStay,
  onQuit,
}: {
  onStay: () => void;
  onQuit: () => void;
}) {
  // Whole dialog is now an iOS-style bottom Sheet (drag-to-dismiss,
  // safe-area-aware, no shadow seam at the bottom — the seam fixes
  // we previously layered on the floating dialog are no longer
  // needed). The old centered-floating box read as "web" — Sheet
  // reads as native. Drag down on the handle = "stay" (safe choice).
  return (
    <Sheet open onClose={onStay} ariaLabel="Quit lesson?">
      <div
        className="font-hanzi text-5xl text-center mb-3"
        style={{ fontWeight: 700, color: "var(--cinnabar-deep)" }}
        aria-hidden
      >
        退
      </div>
      <h3 className="text-xl font-extrabold tracking-tight text-center mb-1">
        Wait, don&apos;t go!
      </h3>
      <p className="text-sm text-muted-foreground text-center leading-relaxed mb-5">
        You&apos;ll lose your progress in this lesson if you quit now.
      </p>
      <div className="space-y-2">
        <button type="button" onClick={onStay} className="btn-duo btn-duo-jade">
          Keep learning
        </button>
        <button
          type="button"
          onClick={onQuit}
          className="btn-duo btn-duo-ghost btn-duo-sm"
        >
          End session
        </button>
      </div>
    </Sheet>
  );
}

// ---------- Subcomponents ----------

// All MCQ-style exercise kinds share a shape (choices/choiceWords/
// answerIdx). Trace is intentionally excluded — it has its own renderer
// (<TraceExercise />) and goes through a different completion path.
type MCQExercise = Exclude<Exercise, { kind: "trace" }>;

function ExerciseView({
  ex,
  picked,
  revealed,
  shake,
  onPick,
}: {
  ex: MCQExercise;
  picked: number | null;
  revealed: boolean;
  shake: boolean;
  onPick: (idx: number) => void;
}) {
  // Question label — back in per the "Duolingo 1:1 layout" request.
  // Bold uppercase, near the top of the exercise card. Duolingo always
  // shows this; it tells the user *what* they're being asked, which
  // becomes important when the answer area can be hanzi, pinyin, or
  // English (otherwise the user has to guess which mode they're in).
  const promptLabel =
    ex.kind === "meaning"
      ? "WHAT DOES THIS MEAN?"
      : ex.kind === "pinyin"
        ? "PICK THE PINYIN"
        : "PICK THE HANZI";

  return (
    // User: "there is still a lot of space between hitting the top and
    // the side so make everything bigger so that it's easier to learn".
    // Side padding shrunk p-2 → px-0.5 (basically edge-to-edge on phone)
    // so the content fills the viewport. Question label went 12px → 14px,
    // bigger label margin → tighter, and choice tiles below get larger
    // padding + bigger font.
    <div className={`px-0.5 sm:px-3 ${shake ? "shake" : ""}`}>
      <div className="flex items-center gap-2 mb-3 sm:mb-4">
        {/* "Review" chip — this word came from the Mistake Bank, not
            this lesson. Without the chip users think "why is this
            word here, it's not in my unit" (it isn't — it's their
            own past mistake coming back for a second chance). */}
        {ex.review && (
          <span
            className="inline-flex items-center h-6 px-2.5 rounded-full text-[10px] uppercase tracking-[0.22em] font-extrabold"
            style={{
              background: "var(--apricot, #f3b14a)",
              color: "#5a3b06",
            }}
          >
            ↻ Review
          </span>
        )}
        <span className="text-[14px] sm:text-[15px] font-extrabold text-foreground/90 tracking-tight">
          {promptLabel}
        </span>
      </div>
      <Prompt ex={ex} />

      {/* Grid columns adapt to choice length: meaning has long English
          strings ("very, extremely, super") → 1 col so they fit without
          wrapping. pinyin (4-8 chars) and hanzi (1-2 chars) are short →
          2 cols even on phone, which halves the vertical footprint of
          the answer area (~108px vs 224px) and is the difference
          between "everything fits" and "you have to scroll." */}
      <div
        className={`grid gap-2.5 sm:gap-3 mt-4 sm:mt-6 ${
          ex.kind === "meaning"
            ? "grid-cols-1 sm:grid-cols-2"
            : "grid-cols-2"
        }`}
      >
        {ex.choices.map((c, idx) => {
          const isCorrect = idx === ex.answerIdx;
          const isPicked = idx === picked;

          // Duolingo-tile colors. Three states, four post-reveal sub-states.
          //   default    – white face, thin grey border, hard grey ledge
          //   selected   – breeze (blue) face + ring + matching ledge
          //   right      – jade fill, white text
          //   wrong      – cinnabar fill, white text (only on picked one)
          //   muted-out  – the un-picked wrong ones after reveal
          let borderColor = "var(--border)";
          let bgColor = "var(--surface)";
          let textColor = "var(--foreground)";
          let ledgeColor = "var(--border)";
          if (revealed) {
            if (isCorrect) {
              borderColor = "var(--jade-deep)";
              bgColor = "var(--jade)";
              textColor = "#fff";
              ledgeColor = "var(--jade-deep)";
            } else if (isPicked) {
              borderColor = "var(--cinnabar-deep)";
              bgColor = "var(--cinnabar)";
              textColor = "#fff";
              ledgeColor = "var(--cinnabar-deep)";
            } else {
              borderColor = "var(--border)";
              bgColor = "var(--surface)";
              textColor = "var(--muted-foreground)";
              ledgeColor = "var(--border)";
            }
          } else if (isPicked) {
            borderColor = "var(--breeze-deep)";
            bgColor = "color-mix(in oklab, var(--breeze) 14%, white)";
            textColor = "var(--breeze-deep)";
            ledgeColor = "var(--breeze-deep)";
          }
          const mutedCls = revealed && !isCorrect && !isPicked ? "opacity-50" : "";

          // Pulse the correct answer when reveal happens, shake the wrong pick
          const pulseCls = revealed
            ? isCorrect
              ? "answer-correct"
              : isPicked
                ? "answer-wrong"
                : ""
            : "";

          return (
            <button
              // Key includes the exercise IDENTITY (word + kind) so
              // React unmounts + remounts the tile every round.
              // Previously used `i` from the parent's scope — but
              // ExerciseView doesn't receive `i` as a prop, so it
              // threw `ReferenceError: i is not defined` on every
              // lesson load (user "课程那个还是不行").
              key={`${ex.word.hanzi}-${ex.kind}-${idx}`}
              type="button"
              onClick={() => onPick(idx)}
              disabled={revealed}
              // Bigger tiles per "make everything bigger". Padding
              // bumped px-4 / py-3.5 → px-5 / py-5 (~17% taller).
              className={`duo-tile relative text-left rounded-2xl px-5 py-5 sm:py-5 font-bold ${mutedCls} ${pulseCls}`}
              style={{
                ["--tile-ledge" as never]: ledgeColor,
                background: bgColor,
                color: textColor,
                borderColor: borderColor,
              }}
            >
              <span className="inline-flex items-center gap-3.5">
                {/* Number pill on the left — Duolingo always shows
                    this so you can hit `1/2/3/4` on a physical keyboard
                    too. Sized up alongside the rest of the tile. */}
                <span
                  className="grid place-items-center w-7 h-7 rounded-md text-[13px] font-extrabold shrink-0"
                  style={{
                    background:
                      revealed && (isCorrect || isPicked)
                        ? "rgba(255,255,255,0.22)"
                        : isPicked
                          ? "var(--breeze-deep)"
                          : "var(--muted)",
                    color:
                      revealed && (isCorrect || isPicked)
                        ? "rgba(255,255,255,0.95)"
                        : isPicked
                          ? "#fff"
                          : "var(--muted-foreground)",
                  }}
                  aria-hidden
                >
                  {idx + 1}
                </span>
                <span
                  className={
                    ex.kind === "hanzi"
                      ? "font-hanzi text-2xl sm:text-3xl"
                      : "text-[16px] sm:text-[17px] leading-snug"
                  }
                >
                  {c}
                </span>
              </span>
            </button>
          );
        })}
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
    </div>
  );
}

function Prompt({ ex }: { ex: Exercise }) {
  const w: Word = ex.word;
  if (ex.kind === "meaning" || ex.kind === "pinyin") {
    return (
      <div className="relative flex flex-col items-center text-center">
        {/* Hanzi prompt. Sized larger per user "make everything bigger
            so that it's easier to learn" — was 52px on phone (chosen
            for iPhone SE), now 72px. The lesson player no longer
            shares the viewport with the global mobile header (AppShell
            hides it on /lesson/), so there's room to grow without
            forcing a scroll. */}
        <div
          className="font-hanzi text-[72px] sm:text-[96px] leading-[0.95] tracking-tight"
          style={{ fontWeight: 600 }}
        >
          {w.hanzi}
        </div>
        {ex.kind === "meaning" && (
          <div className="text-base sm:text-xl mt-2">
            <TonedPinyin pinyin={w.pinyin} />
          </div>
        )}
        {/* Listen is now a tiny absolutely-positioned speaker icon in
            the corner of the prompt area — was a full pill button that
            ate a row of vertical space. Same affordance, zero footprint. */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            speak(w.hanzi);
          }}
          aria-label="Play audio"
          className="absolute -top-1 right-0 grid place-items-center w-9 h-9 rounded-full bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <Volume2 className="w-4 h-4" aria-hidden />
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center text-center gap-1">
      <div className="text-xl sm:text-3xl font-extrabold tracking-tight leading-tight">
        {w.english}
      </div>
      <div className="text-[11px] sm:text-sm text-muted-foreground italic">
        Tap the matching character.
      </div>
    </div>
  );
}

function FeedbackBar({
  isRight,
  correctWord,
  pickedWord,
  onContinue,
}: {
  isRight: boolean;
  correctWord: Word;
  pickedWord: Word | null;
  onContinue: () => void;
}) {
  const bg = isRight ? "var(--jade)" : "var(--cinnabar)";
  const deep = isRight ? "var(--jade-deep)" : "var(--cinnabar-deep)";
  const showWrongChoice =
    !isRight && pickedWord && pickedWord.hanzi !== correctWord.hanzi;

  return (
    <div
      className="fixed left-0 right-0 bottom-0 z-40 px-3 sm:px-4 pointer-events-none feedback-rise"
      role="status"
      aria-live="polite"
      // Pad the bottom with the home-bar inset (iPhone 14+) so the
      // drawer isn't tucked under the swipe indicator. Without this,
      // on iOS the Continue button could sit ~16px below the visible
      // area when Safari's bottom UI was collapsed.
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
    >
      {/* Compact Duolingo-style drawer. Previously had 4-5 stacked rows
          (title + button + breakdown + example + wrong-pick) so it
          ballooned past 180px and *covered the bottom answer choices*
          (user screenshot showed "apple" hidden behind it). Now: ONE
          row with title + Continue on green, plus ONE compact
          "correct: 你 nǐ — you" line when wrong. Example sentence is
          gone from here — the lesson grade summary will surface those. */}
      <div
        className="mx-auto max-w-2xl rounded-2xl pointer-events-auto px-4 sm:px-5 py-3 sm:py-3.5"
        style={{
          background: bg,
          boxShadow: `0 8px 18px -6px ${deep}, 0 18px 40px -14px rgba(0,0,0,0.25)`,
        }}
      >
        {/* Use CSS Grid with explicit `1fr auto` columns instead of
            flex with min-w-0 — flex layout was letting the .btn-duo's
            `width: 100%` win on some viewports, stacking the Continue
            button on top of the "Correct" text (user: "Correct 和
            Continue 按钮重叠在了一起"). Grid is bulletproof: text
            column gets all remaining space, button gets exactly its
            content size. */}
        <div
          className="grid items-center gap-3"
          style={{ gridTemplateColumns: "1fr auto" }}
        >
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-extrabold tracking-tight text-white leading-tight">
              {isRight ? "Correct" : "Not quite"}
            </div>
            {!isRight && (
              <div className="text-[12px] text-white/85 mt-0.5 leading-snug truncate">
                <span className="font-hanzi" style={{ fontWeight: 600 }}>
                  {correctWord.hanzi}
                </span>
                <span className="mx-1.5 tabular-nums">
                  <FeedbackPinyin pinyin={correctWord.pinyin} />
                </span>
                <span className="text-white/70">— {correctWord.english}</span>
              </div>
            )}
          </div>
          {/* Continue — explicit width auto + display inline-flex inline
              styles to definitively beat .btn-duo's `width: 100%`. */}
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onContinue();
            }}
            className="btn-duo btn-duo-sm"
            style={{
              width: "auto",
              minWidth: 0,
              display: "inline-flex",
              padding: "0 18px",
              background: "#fff",
              color: "var(--foreground)",
              ["--btn-shadow" as never]: deep,
            }}
          >
            Continue →
          </button>
        </div>
      </div>
    </div>
  );
}

/** Pinyin colored by tone, but tinted for white-on-color backgrounds */
function FeedbackPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="tracking-wide">
      {parts.map((p, idx) => (
        <span key={idx}>
          {p.syllable}
          {idx < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

// ---------- End screen ----------

/**
 * Pre-lesson splash. Two visual modes:
 *
 *   wasComplete=false  →  jade "Start" CTA, "12 questions · ~5 min"
 *                         The Duolingo "Ready?" beat for a fresh lesson.
 *   wasComplete=true   →  apricot "Review again" CTA, banner saying
 *                         "你已经完成过" so the user explicitly opts in
 *                         instead of accidentally re-doing a done unit.
 *
 * Both modes share the same hanzi-anchored hero so the user sees what
 * they're about to study before committing.
 */
function LessonIntro({
  lesson,
  questionCount,
  minutes,
  wasComplete,
  onStart,
  onCancel,
}: {
  lesson: Lesson;
  questionCount: number;
  minutes: number;
  wasComplete: boolean;
  onStart: () => void;
  onCancel: () => void;
}) {
  // First two characters of the first word — gives the splash a
  // recognizable visual anchor without needing per-lesson art.
  const hanziPreview = (lesson.words[0]?.hanzi ?? lesson.title ?? "学").slice(0, 2);

  // Vertically centered IN THE LESSON PLAYER (mobile header is hidden
  // on this route — see AppShell). Uses 100dvh because the lesson
  // owns the whole viewport. Reduced top/bottom padding from py-10
  // to py-4 because the user reported "确认开始课程的按键也被往下
  // 移了" + "你就把所有东西几乎都往中间放一点，然后删掉所有非常
  // 大的白色空间".
  return (
    <div className="min-h-dvh flex items-center justify-center px-5 sm:px-6 py-4 fade-up">
     <div className="w-full max-w-md">
      {wasComplete && (
        <div
          className="rounded-2xl px-4 py-3 mb-5 text-center text-[12px] font-bold tracking-tight"
          style={{
            background: "var(--jade-soft, color-mix(in oklab, var(--jade) 18%, white))",
            color: "var(--jade-deep)",
            border: "1px solid color-mix(in oklab, var(--jade) 40%, transparent)",
          }}
        >
          ✓ 你已经完成过这一单元 · Already mastered
        </div>
      )}

      <div
        className="rounded-3xl border-2 bg-surface p-6 sm:p-7 text-center"
        style={{
          borderColor: wasComplete ? "var(--apricot)" : "var(--breeze)",
          boxShadow: wasComplete
            ? "0 18px 36px -12px var(--apricot), 0 4px 10px -4px rgba(13,17,36,0.15)"
            : "0 18px 36px -12px var(--breeze), 0 4px 10px -4px rgba(13,17,36,0.15)",
        }}
      >
        {/* Hanzi preview from the lesson's first word — gives the
            screen a visual hook so it's not just text. */}
        <div
          className="font-hanzi mb-4 leading-none"
          style={{
            fontWeight: 600,
            fontSize: hanziPreview.length === 1 ? 96 : 72,
            color: wasComplete ? "var(--apricot-deep)" : "var(--breeze-deep)",
          }}
        >
          {hanziPreview}
        </div>

        <div
          className="text-[11px] uppercase tracking-[0.28em] font-extrabold mb-2"
          style={{ color: wasComplete ? "var(--apricot-deep)" : "var(--breeze-deep)" }}
        >
          {wasComplete ? "Review unit" : "Lesson"}
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-4">
          {lesson.title}
        </h2>

        {/* Three quick stats — count, time, type — so user knows what
            they're committing to before tapping Start. */}
        <div className="grid grid-cols-3 gap-2 mb-6 text-[10px] uppercase tracking-[0.18em] font-bold text-muted-foreground">
          <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/40">
            <span className="text-foreground text-base font-extrabold tabular-nums">
              {questionCount}
            </span>
            questions
          </div>
          <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/40">
            <span className="text-foreground text-base font-extrabold tabular-nums">
              ~{minutes}m
            </span>
            time
          </div>
          <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted/40">
            <span className="text-foreground text-base font-extrabold tabular-nums">
              {lesson.words.length}
            </span>
            words
          </div>
        </div>

        <button
          type="button"
          onClick={() => { hapticTap(); onStart(); }}
          className={`btn-duo ${wasComplete ? "btn-duo-apricot" : "btn-duo-jade"} mb-2`}
        >
          {wasComplete ? "Review again →" : "Start lesson →"}
        </button>
        <button
          type="button"
          onClick={() => { hapticTap(); onCancel(); }}
          className="btn-duo btn-duo-ghost btn-duo-sm"
        >
          Maybe later
        </button>
      </div>
     </div>
    </div>
  );
}

function DoneView({
  grade,
  lesson,
  correct,
  total,
  elapsedSec,
  nextHref,
  reward,
}: {
  grade: number;
  lesson: Lesson;
  correct: number;
  total: number;
  elapsedSec: number;
  nextHref?: string;
  reward: LessonRewardResult | null;
}) {
  const pct = Math.round((correct / total) * 100);
  // Count the score % up from 0 — a small "juice" detail that makes the
  // number feel earned instead of just appearing.
  const [shownPct, setShownPct] = useState(0);
  // Big-haptic + fanfare when the done screen mounts. Like Duolingo's
  // chunky "buzz buzz BUZZ" + the little ascending jingle.
  useEffect(() => {
    hapticTriumph();
    soundComplete();
    const start = performance.now();
    const dur = 900;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      // ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setShownPct(Math.round(eased * pct));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      // Clear the global coin-toast suppress flag on unmount —
      // prevents the 4-s setTimeout window from accidentally silencing
      // later earns if the user navigates away from /lesson before
      // the timer fires. User: "the suppress flag could leak".
      if (typeof window !== "undefined") {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).__inkSuppressCoinToast = false;
        } catch {}
      }
    };
  }, [pct]);
  return (
    <div
      // Vertically centered. User: "more middle page and more clean".
      // Lesson player owns the whole viewport (mobile header hidden
      // on /lesson/, /grade/<n>/<lesson>) so we use 100dvh with flex
      // centering instead of the old 72-px-of-top-padding stack.
      className="fade-up text-center min-h-dvh flex flex-col items-center justify-center px-5 py-6"
      style={{
        // Tiny safe-area cushion so 成 doesn't kiss the Dynamic Island
        // on the rare device where the header path doesn't apply.
        paddingTop: "max(env(safe-area-inset-top, 0px), 24px)",
      }}
    >
      <ConfettiBurst />
      <div className="text-[11px] uppercase tracking-[0.22em] text-jade-deep font-bold mb-2">
        Lesson complete · 完成
      </div>
      <div
        className="font-hanzi text-[112px] sm:text-[128px] leading-none text-jade-deep mb-3 spring"
        style={{ fontWeight: 600 }}
      >
        成
      </div>
      <h2 className="text-2xl sm:text-[32px] font-extrabold tracking-tight mb-1.5 max-w-md">
        {lesson.title} — done.
      </h2>
      <p className="text-sm text-muted-foreground leading-snug mb-5 max-w-xs">
        {lesson.words.length} new{" "}
        {lesson.words.length === 1 ? "word" : "words"} added to your review
        queue.
      </p>

      {/* Coin reward chip — the in-page chip is the SOLE visual for
          the credit now; CoinEarnToast is suppressed during this
          window (see LessonSession persist effect). User: "the award
          card pop up before the lesson end page pop up so make that
          different". */}
      <CoinRewardBurst reward={reward} />

      <div className="grid grid-cols-2 gap-3 max-w-xs w-full mx-auto mb-6">
        <Stat label="Score" value={`${shownPct}%`} sub={`${correct}/${total}`} />
        <Stat label="Time" value={`${elapsedSec}s`} sub="" />
      </div>

      {/* CTAs — two distinct destinations, NOT one ambiguous "Continue":
            • "Continue →"     → next lesson in the unit (if there is one)
            • "Back to home"   → /today path home

          User: "completed a unit, the button should either say
          'continue' and go to the next unit, or say 'back to home'".
          The old layout always said "Continue" but actually went to
          /today, which was misleading. Now the label matches the
          destination exactly.

          Extra top margin (mt-4) per user "把它位置往下放一点" —
          gives the buttons a clear break from the stats grid above
          so the thumb finds them naturally. */}
      <div className="flex flex-col items-stretch gap-2.5 w-full max-w-xs mx-auto mt-4">
        {nextHref ? (
          <>
            {/* Has next lesson → Continue is primary (most users want
                to keep going), Back to home is secondary ghost. */}
            <Link
              href={nextHref}
              onClick={hapticTap}
              className="press inline-flex items-center justify-center h-14 px-7 rounded-full text-white text-base font-extrabold tracking-tight"
              style={{
                background: "var(--cinnabar)",
                boxShadow: "0 5px 0 var(--cinnabar-deep)",
              }}
            >
              Continue →
            </Link>
            <Link
              href="/today"
              onClick={hapticTap}
              className="btn-duo btn-duo-ghost btn-duo-sm"
            >
              Back to home
            </Link>
          </>
        ) : (
          /* End of the unit → only Back to home, but as the big
             primary cinnabar button so it doesn't feel demoted. */
          <Link
            href="/today"
            onClick={hapticTap}
            className="press inline-flex items-center justify-center h-14 px-7 rounded-full text-white text-base font-extrabold tracking-tight"
            style={{
              background: "var(--cinnabar)",
              boxShadow: "0 5px 0 var(--cinnabar-deep)",
            }}
          >
            Back to home
          </Link>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">
        {label}
      </div>
      <div className="text-xl font-extrabold tabular-nums leading-none">
        {value}
      </div>
      {sub && <div className="text-[10px] text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

/**
 * Coin-reward chip on the done screen — the "+15 金 · first clear!"
 * confetti-adjacent prize. Count-up animation on the number so it
 * feels earned. Stays clear of:
 *
 *   • `reward === null` — happens for a single frame between phase
 *     flipping to "done" and the persist effect running. Render
 *     nothing rather than a flickering zero.
 *   • `reward.earned === 0` — happens when the user replays the same
 *     lesson twice in one day (daily cap). Hide the chip; no point
 *     telling them they got nothing.
 */
function CoinRewardBurst({ reward }: { reward: LessonRewardResult | null }) {
  const earned = reward?.earned ?? 0;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (earned <= 0) return;
    let raf = 0;
    const start = performance.now();
    const dur = 700;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(eased * earned));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [earned]);

  if (!reward || reward.earned <= 0) return null;
  return (
    <div className="flex justify-center mb-6">
      <div
        className="spring inline-flex items-center gap-2 rounded-full pl-1.5 pr-4 py-1.5"
        style={{
          background: "var(--cinnabar-soft)",
          border: "1px solid color-mix(in srgb, var(--cinnabar) 30%, transparent)",
          boxShadow: "0 6px 14px -6px rgba(192,57,43,0.35)",
        }}
        aria-live="polite"
      >
        <span
          aria-hidden
          className="grid place-items-center rounded-full font-hanzi"
          style={{
            width: 28, height: 28,
            background: "var(--cinnabar)", color: "#fff",
            fontSize: 14, fontWeight: 700, lineHeight: 1,
          }}
        >
          金
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-xl font-extrabold tabular-nums text-cinnabar-deep leading-none">
            +{shown}
          </span>
          <span className="text-[11px] uppercase tracking-[0.18em] font-extrabold text-cinnabar-deep/85">
            coins
          </span>
        </span>
        {reward.firstTime && (
          <span className="ml-1 text-[10px] uppercase tracking-[0.18em] font-extrabold px-2 py-0.5 rounded-full bg-cinnabar text-white">
            First clear!
          </span>
        )}
      </div>
    </div>
  );
}
