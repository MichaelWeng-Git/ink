"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  saveOnboarding,
  isOnboarded,
  dismissOnboarding,
  type OnboardingState,
} from "@/lib/onboarding";
import { unlockLevel } from "@/lib/placement";
import type { HSKCourseLevel } from "@/lib/hsk-courses";
import InkBuddy from "@/components/InkBuddy";
import PlacementTest from "@/components/PlacementTest";

type Goal = OnboardingState["goal"];
type Level = NonNullable<OnboardingState["startingLevel"]>;

// Onboarding shrunk from 3 questions → 2 per user request: drop the
// "minutes per day" prompt entirely (the user can set it in /settings
// later — we default to 10 silently). Going from 3 steps to 2 cuts
// install-to-first-lesson time by a third.
type Step = 1 | 2;
const TOTAL_STEPS = 2;
const DEFAULT_MINUTES = 10;

const GOAL_OPTIONS: { id: Goal; hanzi: string; label: string }[] = [
  { id: "curiosity", hanzi: "好", label: "Just curious" },
  { id: "travel",    hanzi: "行", label: "Travel · 旅行" },
  { id: "family",    hanzi: "家", label: "Family · 家人" },
  { id: "heritage",  hanzi: "根", label: "Heritage · 寻根" },
  { id: "exam",      hanzi: "考", label: "HSK exam · 考试" },
  { id: "work",      hanzi: "工", label: "Work · 工作" },
  { id: "school",    hanzi: "校", label: "School · 学校" },
  { id: "other",     hanzi: "他", label: "Something else" },
];

const LEVEL_OPTIONS: { id: Level; hanzi: string; label: string; sub: string }[] = [
  { id: "new",      hanzi: "始", label: "Brand new",     sub: "I don't know any Chinese." },
  { id: "basic",    hanzi: "初", label: "Some basics",   sub: "I know hello, thanks, numbers." },
  { id: "hsk1",     hanzi: "一", label: "HSK 1 done",    sub: "I can read short sentences." },
  { id: "hsk2plus", hanzi: "多", label: "Further along", sub: "I'll place into a higher level." },
];

const QUESTION: Record<Step, { hanzi: string; en: string }> = {
  1: { hanzi: "你为什么想学中文？", en: "What brings you here?" },
  2: { hanzi: "你现在是什么水平？", en: "Where are you starting from?" },
};

type Phase = "questions" | "pick-level" | "placement";

// Expanded from [2,3,4,5,6] → full HSK 2-9 so an advanced learner
// (e.g. self-reports HSK 8) can test into their actual level instead
// of being capped at 6 and forced to re-test later.
const TESTABLE_LEVELS: HSKCourseLevel[] = [2, 3, 4, 5, 6, 7, 8, 9];

// LEGACY: the modal Onboarding wizard used to auto-open here on any
// protected page. Replaced by /onboarding/level (a real route) which
// the LoginCard pushes to after sign-in. We KEEP the modal exporting
// (still mounted in app/layout.tsx so any explicit `?showOnboard=1`
// trigger still works) but it no longer auto-opens — auto-opening
// raced with RequireAuthGate and produced the "random teleport" bug
// the user kept hitting.
function shouldOpenInitially(pathname: string): boolean {
  if (typeof window === "undefined") return false;
  // ONLY way to surface the legacy wizard now: explicit URL flag for
  // debug / screenshot purposes. Otherwise stays dormant.
  if (typeof window !== "undefined" && window.location.search.includes("showOnboard=1")) {
    return true;
  }
  // `noOnboard=1` still has its old job: mark user as onboarded so
  // RequireAuthGate / level-picker route doesn't gate them either.
  if (typeof window !== "undefined" && window.location.search.includes("noOnboard=1")) {
    return false;
  }
  void pathname;
  return false;
}

export default function Onboarding() {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState<boolean>(() => shouldOpenInitially(pathname));
  const [phase, setPhase] = useState<Phase>("questions");
  const [step, setStep] = useState<Step>(1);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [testLevel, setTestLevel] = useState<HSKCourseLevel | null>(null);
  const router = useRouter();

  // Side-effect for the `?noOnboard=1` escape hatch — marks the user
  // onboarded so neither this modal NOR the new RequireAuthGate (in
  // app/layout.tsx) will gate them. Unchanged from the old behavior.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.search.includes("noOnboard=1") && !isOnboarded()) {
      dismissOnboarding();
    }
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const skip = () => {
    dismissOnboarding();
    setOpen(false);
  };

  const back = () => {
    if (step === 1) {
      skip();
      return;
    }
    setStep((s) => (s - 1) as Step);
  };

  const canContinue =
    (step === 1 && !!goal) ||
    (step === 2 && !!level);

  const persistAndFinish = (unlockUpTo: HSKCourseLevel | null) => {
    if (!goal || !level) return;
    saveOnboarding({
      goal,
      // minutesPerDay isn't asked during onboarding anymore — silently
      // default it. User can change in /settings if they care.
      minutesPerDay: DEFAULT_MINUTES,
      startingLevel: level,
      displayName: "",
      completedAt: Date.now(),
    });
    // Auto-unlock based on self-reported level
    if (unlockUpTo) unlockLevel(unlockUpTo);
    setOpen(false);
    // The wizard is a fullscreen overlay on top of /today (NOT a
    // separate route), so router.push("/today") is a no-op when the
    // user already started there — meaning the page keeps whatever
    // scroll position the underlying tree had when the modal opened
    // (often mid-list, so the user lands somewhere weird and has to
    // scroll up). Force the top after the overlay tears down.
    if (typeof window !== "undefined") {
      // rAF so the scroll happens after the overlay's exit transition
      // has paint-committed, not while the overlay is still on screen.
      window.requestAnimationFrame(() => window.scrollTo(0, 0));
    }
    // Only route if we're NOT already on /today (e.g. wizard was
    // triggered from /login or a deep link).
    if (pathname !== "/today") router.push("/today");
  };

  const advance = () => {
    if (!canContinue) return;
    if (step < TOTAL_STEPS) {
      setStep((s) => (s + 1) as Step);
      return;
    }
    // Final question step (step 2 = level)
    if (!level) return;
    // "Further along" → ask which level to test for next
    if (level === "hsk2plus") {
      setPhase("pick-level");
      return;
    }
    // "HSK 1 done" → trust them, unlock HSK 2 directly
    if (level === "hsk1") {
      persistAndFinish(2);
      return;
    }
    // new / basic → start at HSK 1 (no unlock needed)
    persistAndFinish(null);
  };

  if (!open) return null;

  // ─── Placement test phase ──────────────────────────────────────
  // The PlacementTest component renders fullscreen on its own portal,
  // so we hand the rest of the screen over to it entirely.
  if (phase === "placement" && testLevel !== null) {
    return (
      <PlacementTest
        level={testLevel}
        onClose={() => {
          // Bailed mid-test: keep their self-reported level, no unlock change
          persistAndFinish(null);
        }}
        onPass={() => {
          // Passed — unlock that level + finish onboarding
          persistAndFinish(testLevel);
        }}
      />
    );
  }

  // ─── Level-picker phase (between questions and placement) ──────
  if (phase === "pick-level") {
    return (
      <div
        role="dialog"
        aria-label="Pick your starting level"
        className="fixed inset-0 z-[60] bg-background flex flex-col fade-in"
      >
        <header
        className="flex items-center gap-4 px-5 sm:px-8 pb-4"
        // Push the back/progress row below the Dynamic Island / notch.
        // The wizard is a fullscreen portal so it doesn't inherit
        // AppShell's safe-area padding.
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 16px)" }}
      >
          <button
            type="button"
            onClick={() => setPhase("questions")}
            className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors shrink-0"
            aria-label="Previous step"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <div
            className="flex-1 h-2 rounded-full overflow-hidden"
            style={{ background: "color-mix(in oklab, var(--foreground) 10%, transparent)" }}
          >
            <div
              className="h-full rounded-full"
              style={{ width: "100%", background: "var(--breeze)" }}
            />
          </div>
          <button
            type="button"
            onClick={() => persistAndFinish(null)}
            className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground/70 hover:text-foreground font-bold shrink-0"
          >
            Skip
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 sm:px-8 pb-10">
          <div className="mx-auto max-w-2xl pt-4 sm:pt-10">
            <div className="flex items-end gap-4 mb-10 sm:mb-12">
              <div className="shrink-0">
                <InkBuddy size={88} mood="happy" tint="var(--breeze)" />
              </div>
              <div
                className="card-float rounded-3xl px-5 py-4 bg-surface relative max-w-md"
                style={{ borderBottomLeftRadius: 8 }}
              >
                <p
                  className="font-hanzi text-lg sm:text-xl leading-snug text-foreground"
                  style={{ fontWeight: 500 }}
                >
                  你已经学到第几级了？
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Pick a level — we&apos;ll give you a quick test. Pass and
                  everything up to that level unlocks.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TESTABLE_LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => {
                    setTestLevel(lv);
                    setPhase("placement");
                  }}
                  className="card-float relative flex items-center gap-3.5 px-4 py-4 rounded-2xl text-left transition-colors bg-surface hover:bg-breeze-soft"
                >
                  <span
                    aria-hidden
                    className="grid place-items-center shrink-0 rounded-xl font-hanzi"
                    style={{
                      width: 44,
                      height: 44,
                      fontSize: 20,
                      fontWeight: 700,
                      background: "var(--breeze)",
                      color: "white",
                    }}
                  >
                    {lv}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-extrabold tracking-tight">
                      Test for HSK {lv}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      10 questions · ~2 min
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => persistAndFinish(null)}
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 font-semibold"
              >
                Skip — start at HSK 1
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Default: question phase (current 3-step Q&A) ──────────────
  const q = QUESTION[step];

  return (
    <div
      role="dialog"
      aria-label="Welcome to Ink"
      className="fixed inset-0 z-[60] bg-background flex flex-col fade-in"
    >
      {/* Top bar — back arrow + progress + skip */}
      <header
        className="flex items-center gap-4 px-5 sm:px-8 pb-4"
        // Push the back/progress row below the Dynamic Island / notch.
        // The wizard is a fullscreen portal so it doesn't inherit
        // AppShell's safe-area padding.
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 16px)" }}
      >
        <button
          type="button"
          onClick={back}
          className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors shrink-0"
          aria-label={step === 1 ? "Skip onboarding" : "Previous step"}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>

        {/* Progress */}
        <div
          className="flex-1 h-2 rounded-full overflow-hidden"
          style={{ background: "color-mix(in oklab, var(--foreground) 10%, transparent)" }}
        >
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${(step / TOTAL_STEPS) * 100}%`,
              background: "var(--breeze)",
            }}
          />
        </div>

        <button
          type="button"
          onClick={skip}
          className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground/70 hover:text-foreground font-bold shrink-0"
        >
          Skip
        </button>
      </header>

      {/* Main content — Mò Mò + speech bubble + options */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-8 pb-32">
        <div className="mx-auto max-w-2xl pt-4 sm:pt-10">
          {/* Mò Mò speaking */}
          <div className="flex items-end gap-4 mb-10 sm:mb-12">
            <div className="shrink-0">
              <InkBuddy size={88} mood="wave" tint="var(--breeze)" />
            </div>
            <div className="relative max-w-md">
              <div
                className="card-float rounded-3xl px-5 py-4 bg-surface"
                style={{
                  borderBottomLeftRadius: 8,
                }}
              >
                <p
                  className="font-hanzi text-lg sm:text-xl leading-snug text-foreground"
                  style={{ fontWeight: 500 }}
                >
                  {q.hanzi}
                </p>
                <p className="text-xs text-muted-foreground mt-1">{q.en}</p>
              </div>
            </div>
          </div>

          {/* Options grid */}
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GOAL_OPTIONS.map((o) => (
                <Option
                  key={o.id}
                  selected={goal === o.id}
                  onClick={() => setGoal(o.id)}
                  hanzi={o.hanzi}
                  label={o.label}
                />
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LEVEL_OPTIONS.map((o) => (
                <Option
                  key={o.id}
                  selected={level === o.id}
                  onClick={() => setLevel(o.id)}
                  hanzi={o.hanzi}
                  label={o.label}
                  sub={o.sub}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sticky bottom CTA */}
      <div
        className="absolute bottom-0 left-0 right-0 border-t border-border bg-background/90 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 px-5 sm:px-8 py-4"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
      >
        <div className="mx-auto max-w-2xl flex items-center justify-between gap-4">
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-semibold">
            {step} / {TOTAL_STEPS}
          </div>
          <button
            type="button"
            onClick={advance}
            disabled={!canContinue}
            // Duolingo-tier primary CTA — fat ledge in jade, presses
            // flush. The shape (h-56, 16px radius) matches every other
            // primary CTA across the app so muscle memory is identical
            // wherever the user lands.
            className="btn-duo btn-duo-jade w-auto px-10"
          >
            {step === TOTAL_STEPS ? "Begin" : "Continue"} →
          </button>
        </div>
      </div>
    </div>
  );
}

function Option({
  selected,
  onClick,
  hanzi,
  label,
  sub,
}: {
  selected: boolean;
  onClick: () => void;
  hanzi: string;
  label: string;
  sub?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card-float relative flex items-center gap-3.5 px-4 py-4 rounded-2xl text-left transition-colors"
      style={{
        background: selected ? "var(--breeze-soft)" : "var(--surface)",
        boxShadow: selected
          ? `0 1px 2px rgba(20,20,30,0.06), 0 6px 18px -6px var(--breeze), inset 0 0 0 2px var(--breeze)`
          : undefined,
      }}
    >
      <span
        aria-hidden
        className="grid place-items-center shrink-0 rounded-xl font-hanzi"
        style={{
          width: 44,
          height: 44,
          fontSize: hanzi.length > 1 ? 18 : 22,
          fontWeight: 700,
          background: selected ? "var(--breeze)" : "var(--muted)",
          color: selected ? "white" : "var(--foreground)",
        }}
      >
        {hanzi}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-extrabold tracking-tight leading-tight">
          {label}
        </span>
        {sub && (
          <span className="block text-xs text-muted-foreground mt-0.5 leading-snug">
            {sub}
          </span>
        )}
      </span>
    </button>
  );
}
