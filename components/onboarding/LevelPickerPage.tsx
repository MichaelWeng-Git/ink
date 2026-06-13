"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  saveOnboarding,
  getOnboarding,
} from "@/lib/onboarding";
import { unlockLevel } from "@/lib/placement";
import type { HSKCourseLevel } from "@/lib/hsk-courses";
import InkBuddy from "@/components/InkBuddy";

// Lazy — only mounted when the user picks a level that needs testing.
const PlacementTest = dynamic(() => import("@/components/PlacementTest"), {
  ssr: false,
});

/**
 * Post-login level question. Single screen, Duolingo-style: each
 * option is a friendly statement about what the user knows, NOT a
 * bare HSK number. The mapping to HSK level is computed from the
 * option, so we never expose "HSK 2 unlock / HSK 6 unlock" tiles to
 * the user — the previous two-page picker confused them ("为什么显示
 * 的还是 HSK 2 解锁、6 解锁之类的").
 *
 * Behavior per option:
 *   sampleHsk = null → start at HSK 1 fresh, no test
 *   sampleHsk = 2    → grandfather them to HSK 2 directly (trivial level)
 *   sampleHsk = 3+   → run a PlacementTest at that level; pass → unlock
 *
 * After whichever path, write onboarding state and replace() to /today.
 */

type Option = {
  id: string;
  hanzi: string;
  label: string;
  sample: string; // a tiny example of what they know at this level
  targetHsk: HSKCourseLevel | null;
  needsTest: boolean;
};

const OPTIONS: Option[] = [
  {
    id: "new",
    hanzi: "始",
    label: "I'm brand new",
    sample: "Never studied Chinese before",
    targetHsk: null,
    needsTest: false,
  },
  {
    id: "basics",
    hanzi: "初",
    label: "I know a few words",
    sample: "你好, 谢谢, 1-10",
    targetHsk: null,
    needsTest: false,
  },
  {
    id: "elementary",
    hanzi: "二",
    label: "I can manage simple chats",
    sample: "你叫什么名字？我想喝水",
    targetHsk: 2,
    needsTest: false,
  },
  {
    id: "intermediate",
    hanzi: "中",
    label: "I can read short articles",
    sample: "新闻标题、菜单、地铁标识",
    targetHsk: 4,
    needsTest: true,
  },
  {
    id: "advanced",
    hanzi: "高",
    label: "I'm fluent in most situations",
    sample: "看电视剧、写邮件、争论",
    targetHsk: 6,
    needsTest: true,
  },
  {
    id: "proficient",
    hanzi: "通",
    label: "I'm near-native",
    sample: "古文、专业术语都没问题",
    targetHsk: 8,
    needsTest: true,
  },
];

export default function LevelPickerPage() {
  const router = useRouter();
  const params = useSearchParams();
  const nextHref = params.get("next") || "/today";

  const [selected, setSelected] = useState<string | null>(null);
  const [testingLevel, setTestingLevel] = useState<HSKCourseLevel | null>(null);
  // User audit #12: "注册完的欢迎仪式". When a brand-new account just
  // signed up, the auth handler in LoginCard sets
  // sessionStorage["ink.just-signed-up"] = "1" and routes them HERE.
  // Without this, they land directly on the level question with no
  // acknowledgement that they JUST joined. Show a one-screen ceremony
  // ("Welcome to Ink") that they tap through, then fall into the
  // normal level picker. Flag is consumed on dismiss so coming back
  // to /onboarding/level later doesn't re-trigger.
  const [showWelcome, setShowWelcome] = useState(false);
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem("ink.just-signed-up") === "1") {
        setShowWelcome(true);
      }
    } catch {}
  }, []);
  const dismissWelcome = () => {
    try {
      window.sessionStorage.removeItem("ink.just-signed-up");
    } catch {}
    setShowWelcome(false);
  };

  // Reuse any existing onboarding state to not clobber prior goal /
  // displayName when persisting.
  const [existing, setExisting] = useState<
    ReturnType<typeof getOnboarding> | null
  >(null);
  useEffect(() => {
    setExisting(getOnboarding());
  }, []);

  const persistAndFinish = (unlockUpTo: HSKCourseLevel | null) => {
    const opt = OPTIONS.find((o) => o.id === selected);
    saveOnboarding({
      goal: existing?.goal ?? "other",
      minutesPerDay: existing?.minutesPerDay ?? 10,
      startingLevel: opt
        ? opt.targetHsk
          ? "hsk2plus"
          : opt.id === "new"
            ? "new"
            : "basic"
        : "new",
      displayName: existing?.displayName ?? "",
      completedAt: Date.now(),
    });
    if (unlockUpTo) unlockLevel(unlockUpTo);
    router.replace(nextHref);
  };

  const advance = () => {
    const opt = OPTIONS.find((o) => o.id === selected);
    if (!opt) return;
    // No-test paths (beginner / basics / elementary) → unlock directly
    // and drop them in.
    if (!opt.needsTest) {
      persistAndFinish(opt.targetHsk);
      return;
    }
    // Test path → mount PlacementTest at the chosen level. On pass it
    // calls unlockLevel itself; we still wrap with persistAndFinish so
    // onboarding state is written either way.
    if (opt.targetHsk) setTestingLevel(opt.targetHsk);
  };

  // ── Phase: post-signup welcome ceremony (#12) ─────────────────
  if (showWelcome) {
    return (
      <div
        className="min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center relative overflow-hidden"
        style={{
          background:
            "radial-gradient(circle at 30% 20%, var(--cinnabar-soft) 0%, var(--background) 55%), radial-gradient(circle at 80% 90%, var(--breeze-soft) 0%, transparent 55%)",
        }}
      >
        {/* Confetti dots */}
        <span aria-hidden style={{ position: "absolute", top: "12%", left: "20%", width: 12, height: 12, borderRadius: 999, background: "var(--cinnabar)", opacity: 0.6 }} />
        <span aria-hidden style={{ position: "absolute", top: "18%", right: "16%", width: 9, height: 9, borderRadius: 999, background: "var(--jade)", opacity: 0.7 }} />
        <span aria-hidden style={{ position: "absolute", bottom: "22%", left: "14%", width: 8, height: 8, borderRadius: 999, background: "var(--breeze-deep)", opacity: 0.55 }} />
        <span aria-hidden style={{ position: "absolute", bottom: "30%", right: "22%", width: 11, height: 11, borderRadius: 999, background: "var(--cinnabar-deep)", opacity: 0.5 }} />

        <div
          aria-hidden
          className="mb-6 grid place-items-center"
          style={{
            width: 128,
            height: 128,
            borderRadius: 999,
            background: "var(--cinnabar)",
            color: "#fff",
            fontFamily: "var(--font-hanzi-sans), 'PingFang SC', sans-serif",
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1,
            boxShadow: "0 10px 0 var(--cinnabar-deep), 0 24px 40px -12px rgba(192,57,43,0.45)",
            animation: "welcome-pop 720ms cubic-bezier(0.2, 0.9, 0.3, 1.3) both",
          }}
        >
          墨
        </div>
        <div className="text-[11px] uppercase tracking-[0.32em] font-bold text-cinnabar-deep mb-3">
          Welcome to Ink
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3 leading-tight max-w-sm">
          You&apos;re in. Let&apos;s find your level.
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-8 max-w-xs">
          One quick question, then your first lesson. We&apos;ll learn how you
          learn as you go.
        </p>
        <button
          type="button"
          onClick={dismissWelcome}
          className="press inline-flex items-center justify-center h-14 px-10 rounded-full bg-cinnabar text-white text-[16px] font-extrabold tracking-tight"
          style={{ boxShadow: "0 6px 0 var(--cinnabar-deep)" }}
        >
          Let&apos;s go →
        </button>
        <style jsx>{`
          @keyframes welcome-pop {
            0%   { opacity: 0; transform: scale(0.6) rotate(-8deg); }
            60%  { opacity: 1; transform: scale(1.08) rotate(3deg); }
            100% { opacity: 1; transform: scale(1) rotate(0); }
          }
        `}</style>
      </div>
    );
  }

  // ── Phase: PlacementTest mounted ────────────────────────────────
  if (testingLevel !== null) {
    return (
      <PlacementTest
        level={testingLevel}
        // Failed / quit → still drop them in at HSK 1, mark onboarded
        // so they aren't gated again on next launch.
        onClose={() => persistAndFinish(null)}
        // Passed → PlacementTest already called unlockLevel(testingLevel)
        // internally; we just need to write onboarding state + route.
        onPass={() => persistAndFinish(testingLevel)}
      />
    );
  }

  // ── Main question screen ────────────────────────────────────────
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      {/* Top progress strip — full bar since this IS the only step. */}
      <header
        className="px-5 sm:px-8 pb-4"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 16px)" }}
      >
        <div
          className="h-2 rounded-full overflow-hidden"
          style={{
            background: "color-mix(in oklab, var(--foreground) 10%, transparent)",
          }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: "100%", background: "var(--jade)" }}
          />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 sm:px-8 pb-6">
        <div className="mx-auto max-w-md pt-2">
          {/* Mò Mò greeting */}
          <div className="flex items-end gap-3 mb-6 sm:mb-8">
            <div className="shrink-0">
              <InkBuddy size={72} mood="wave" tint="var(--jade)" />
            </div>
            <div
              className="rounded-3xl px-4 py-3 bg-surface relative max-w-xs"
              style={{
                borderBottomLeftRadius: 8,
                boxShadow: "0 4px 10px -4px rgba(15,18,28,0.15)",
              }}
            >
              <p
                className="font-hanzi text-base sm:text-lg leading-snug text-foreground"
                style={{ fontWeight: 500 }}
              >
                你的中文水平是？
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Where are you starting from?
              </p>
            </div>
          </div>

          {/* Options — single column, friendly statements (no bare HSK
              numbers). User can tap any; the one above their actual
              level gets a small "Test" badge so they know what to
              expect when they continue. */}
          <div className="space-y-2.5">
            {OPTIONS.map((o) => {
              const sel = selected === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelected(o.id)}
                  className="press w-full text-left rounded-2xl px-4 py-3.5 transition-colors flex items-center gap-3.5"
                  style={{
                    background: sel ? "var(--jade-soft, color-mix(in oklab, var(--jade) 14%, white))" : "var(--surface)",
                    border: `2px solid ${sel ? "var(--jade)" : "var(--border)"}`,
                  }}
                >
                  <span
                    aria-hidden
                    className="grid place-items-center shrink-0 rounded-xl font-hanzi"
                    style={{
                      width: 44,
                      height: 44,
                      fontSize: 22,
                      fontWeight: 700,
                      background: sel ? "var(--jade)" : "var(--muted)",
                      color: sel ? "white" : "var(--foreground)",
                    }}
                  >
                    {o.hanzi}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-extrabold tracking-tight leading-tight">
                      {o.label}
                    </span>
                    <span className="block text-[12px] text-muted-foreground mt-0.5 leading-snug truncate">
                      {o.sample}
                    </span>
                  </span>
                  {o.needsTest && (
                    <span
                      className="shrink-0 text-[10px] uppercase tracking-[0.18em] font-extrabold px-2 py-1 rounded-full"
                      style={{
                        background: "var(--apricot-soft, var(--muted))",
                        color: "var(--apricot-deep, var(--foreground))",
                      }}
                    >
                      Test
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sticky CTA */}
      <div
        className="border-t border-border bg-background/95 backdrop-blur px-5 sm:px-8 py-3"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
      >
        <div className="mx-auto max-w-md">
          <button
            type="button"
            onClick={advance}
            disabled={!selected}
            className="btn-duo btn-duo-jade"
          >
            Continue →
          </button>
        </div>
      </div>
    </div>
  );
}
