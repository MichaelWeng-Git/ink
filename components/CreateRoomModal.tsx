"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { getDeviceId } from "@/lib/device";
import { readPlacement } from "@/lib/placement";
import type { ChallengeType } from "@/lib/daily-challenge";
import { hapticTap } from "@/lib/haptic";

/**
 * The "host a room" flow. Replaces the silent inheritance-from-placement
 * approach (which gave the user no idea what they were about to host)
 * with an explicit, readable form:
 *
 *   ┌──────────────────────────────────────────╮
 *   │ HOST A ROOM                              │
 *   │                                          │
 *   │ Game · 玩什么                             │
 *   │ ◉ Vocab  ○ Sentence fill  ○ Pinyin  ○ Mixed │
 *   │                                          │
 *   │ Level · 等级                              │
 *   │ ◉ HSK 4  (down-clamped from your HSK 8)  │
 *   │                                          │
 *   │ [ Cancel ]                  [ Host →  ]  │
 *   ╰──────────────────────────────────────────╯
 *
 * On confirm: POST /api/rooms and route to /room/[code].
 *
 * Note on the level field: the rooms DB still has a CHECK constraint
 * that limits level to 1-4 (see scripts/widen-rooms-level.sql). Until
 * that's widened, we show users on HSK 5-9 a "down-clamped" note so
 * they understand why they can't pick higher.
 */

// User asked for tight Duolingo-style copy here — just the label, no
// "Pick the meaning of each word" explanation per card. Anyone hosting
// already knows what these are (or learns in 1 try). Less reading, more
// playing.
const GAMES: { id: ChallengeType; label: string }[] = [
  { id: "vocab",   label: "Vocab" },
  { id: "reading", label: "Sentence" },
  { id: "writing", label: "Pinyin" },
  { id: "mixed",   label: "Mixed" },
];

export default function CreateRoomModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [game, setGame] = useState<ChallengeType>("vocab");
  const [level, setLevel] = useState<number>(1);
  const [maxLevel, setMaxLevel] = useState<number>(1);
  const [hosting, setHosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Mount + ESC close + body scroll lock
  useEffect(() => {
    if (!open) return;
    setMounted(true);
    const placement = readPlacement().unlocked;
    setMaxLevel(placement);
    // Default to the user's actual level, clamped to 4 by the DB
    // constraint (server clamps too — this just keeps UI honest).
    setLevel(Math.min(placement, 4));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const host = async () => {
    setError(null);
    setHosting(true);
    hapticTap();
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          hostDevice: getDeviceId(),
          level,
          type: game,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
      router.push(`/room/${j.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not host");
      setHosting(false);
    }
  };

  const clampedNote = maxLevel > 4 && level === 4
    ? `Down-clamped from your HSK ${maxLevel} (the multiplayer deck only goes up to HSK 4 for now).`
    : null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Host a room"
      className="fixed inset-0 z-[70] grid place-items-center px-4 fade-in"
      style={{
        background: "rgba(15,18,28,0.55)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-surface p-5 sm:p-6 max-h-[85vh] overflow-y-auto pop"
        style={{
          boxShadow: "0 24px 60px -20px rgba(15,18,28,0.5), 0 8px 16px -8px rgba(15,18,28,0.3)",
          border: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Tight Duolingo-style header — one title, no subtitle, no
            eyebrow. The two pickers below are self-explanatory at this
            point ("Game" + "HSK Level"). */}
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-center mb-4">
          Host a room
        </h2>

        {/* GAME PICKER — labels only, no description per card. */}
        <div className="mb-4">
          <div className="text-[10px] uppercase tracking-[0.22em] font-extrabold text-muted-foreground mb-2 px-1">
            Game
          </div>
          <div className="grid grid-cols-2 gap-2">
            {GAMES.map((g) => {
              const sel = g.id === game;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => { hapticTap(); setGame(g.id); }}
                  className="press rounded-2xl h-12 text-center text-sm font-extrabold tracking-tight transition-colors"
                  style={{
                    background: sel ? "var(--breeze-soft)" : "var(--surface)",
                    color: sel ? "var(--breeze-deep)" : "var(--foreground)",
                    border: `2px solid ${sel ? "var(--breeze)" : "var(--border)"}`,
                  }}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* LEVEL PICKER — 1..4 (DB constraint), grayed-out 5-9 with explainer */}
        <div className="mb-5">
          <div className="text-[10px] uppercase tracking-[0.28em] font-extrabold text-muted-foreground mb-2 px-1">
            HSK Level
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((lv) => {
              const sel = lv === level;
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => { hapticTap(); setLevel(lv); }}
                  className="press rounded-xl py-3 transition-colors"
                  style={{
                    background: sel ? "var(--cinnabar)" : "var(--surface)",
                    color: sel ? "white" : "var(--foreground)",
                    border: `2px solid ${sel ? "var(--cinnabar-deep)" : "var(--border)"}`,
                    boxShadow: sel ? "0 4px 6px -2px var(--cinnabar-deep)" : "0 4px 6px -2px var(--border)",
                  }}
                >
                  <div className="text-[9px] uppercase tracking-[0.2em] font-bold opacity-80">
                    HSK
                  </div>
                  <div className="text-xl font-extrabold tabular-nums leading-none">{lv}</div>
                </button>
              );
            })}
          </div>
          {clampedNote && (
            <div className="mt-2 text-[10px] text-muted-foreground italic px-1">
              {clampedNote}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-3 text-xs font-bold text-cinnabar-deep bg-cinnabar-soft/60 rounded-xl px-3 py-2 break-words">
            {error}
          </div>
        )}

        {/* ACTIONS — Duolingo-style chunky button pair. Cancel uses
            the ghost variant so the eye snaps to Host as the primary. */}
        <div className="flex items-center gap-2 mt-4">
          <button
            type="button"
            onClick={() => { hapticTap(); onClose(); }}
            disabled={hosting}
            className="btn-duo btn-duo-ghost btn-duo-sm flex-1 w-auto"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={host}
            disabled={hosting}
            className="btn-duo btn-duo-cinnabar btn-duo-sm w-auto"
            style={{ flex: "2 2 0%" }}
          >
            {hosting ? "Hosting…" : "Host this room →"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
