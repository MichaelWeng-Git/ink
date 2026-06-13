"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  useQuest,
  questComplete,
  claimQuest,
  QUEST_REWARD,
  type QuestId,
} from "@/lib/daily-quest";
import { hapticTap, hapticTriumph } from "@/lib/haptic";
import { soundComplete } from "@/lib/sound";

/**
 * Daily Quest card — answers "今天该干嘛" in one glance.
 *
 * Three checkable rows (lesson / game / Mò Mò), each a Link into the
 * matching surface, plus a claim button that lights up when all three
 * are done. The card lives at the top of /today, directly under the
 * Kahoot hero tiles — the FIRST actionable thing the user reads.
 *
 * Mount-gated rendering: quest state lives in localStorage, so we
 * render a neutral skeleton until mounted to avoid hydration
 * mismatch.
 */

const TASKS: { id: QuestId; hanzi: string; label: string; href: string }[] = [
  { id: "lesson", hanzi: "学", label: "Finish a lesson", href: "/today#path" },
  { id: "game", hanzi: "戏", label: "Play one game", href: "/game" },
  { id: "momo", hanzi: "墨", label: "Say hi to Mò Mò", href: "/momo" },
];

export default function DailyQuestCard() {
  const quest = useQuest();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const complete = mounted && questComplete(quest);
  const claimed = mounted && quest.claimed;
  const doneCount = mounted
    ? TASKS.filter((t) => quest[t.id]).length
    : 0;

  const onClaim = () => {
    if (claimQuest()) {
      hapticTriumph();
      soundComplete();
    } else {
      hapticTap();
    }
  };

  return (
    <section
      className="rounded-3xl mb-5 overflow-hidden"
      style={{
        background: "var(--surface)",
        border: "2px solid var(--foreground)",
        boxShadow:
          "0 5px 0 var(--foreground), 0 16px 30px -14px rgba(13,17,36,0.25)",
      }}
    >
      {/* Header strip */}
      <div
        className="flex items-center justify-between px-4 py-2.5"
        style={{
          background: claimed
            ? "var(--jade-soft)"
            : "var(--cinnabar-soft)",
          borderBottom: "1.5px solid var(--border)",
        }}
      >
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="grid place-items-center rounded-full font-hanzi"
            style={{
              width: 26,
              height: 26,
              background: claimed ? "var(--jade)" : "var(--cinnabar)",
              color: "#fff",
              fontSize: 14,
              fontWeight: 800,
            }}
          >
            {claimed ? "成" : "今"}
          </span>
          <span className="text-[13px] font-extrabold tracking-tight">
            {claimed ? "All done today!" : "Today's quest"}
          </span>
        </div>
        <span className="text-[11px] font-bold tabular-nums text-muted-foreground">
          {doneCount} / {TASKS.length}
        </span>
      </div>

      {/* Task rows */}
      <div className="divide-y divide-border/60">
        {TASKS.map((t) => {
          const done = mounted && quest[t.id];
          return (
            <Link
              key={t.id}
              href={t.href}
              onClick={hapticTap}
              className="flex items-center gap-3 px-4 py-3"
              aria-label={done ? `${t.label} — done` : t.label}
            >
              {/* Check bubble */}
              <span
                aria-hidden
                className="grid place-items-center rounded-full shrink-0 transition-colors"
                style={{
                  width: 28,
                  height: 28,
                  background: done ? "var(--jade)" : "var(--muted)",
                  border: done
                    ? "2px solid var(--jade-deep)"
                    : "2px solid var(--border)",
                }}
              >
                {done ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="4 12 10 18 20 6" />
                  </svg>
                ) : (
                  <span
                    className="font-hanzi"
                    style={{ fontSize: 13, fontWeight: 800, color: "var(--muted-foreground)" }}
                  >
                    {t.hanzi}
                  </span>
                )}
              </span>
              <span
                className="flex-1 text-[14px] font-bold tracking-tight"
                style={{
                  color: done ? "var(--muted-foreground)" : "var(--foreground)",
                  textDecoration: done ? "line-through" : "none",
                  textDecorationThickness: 2,
                }}
              >
                {t.label}
              </span>
              {!done && (
                <span aria-hidden className="text-muted-foreground text-sm">→</span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Claim row */}
      <div className="px-4 py-3" style={{ borderTop: "1.5px solid var(--border)" }}>
        <button
          type="button"
          disabled={!complete || claimed}
          onClick={onClaim}
          className="press w-full inline-flex items-center justify-center h-11 rounded-full text-[14px] font-extrabold tracking-tight"
          style={{
            background: claimed
              ? "var(--muted)"
              : complete
                ? "var(--cinnabar)"
                : "var(--muted)",
            color: claimed
              ? "var(--muted-foreground)"
              : complete
                ? "#fff"
                : "var(--muted-foreground)",
            boxShadow: complete && !claimed ? "0 4px 0 var(--cinnabar-deep)" : "none",
            cursor: complete && !claimed ? "pointer" : "not-allowed",
          }}
        >
          {claimed
            ? `Claimed +${QUEST_REWARD} 金 · see you tomorrow`
            : complete
              ? `Claim +${QUEST_REWARD} 金`
              : `Finish all 3 → +${QUEST_REWARD} 金`}
        </button>
      </div>
    </section>
  );
}
