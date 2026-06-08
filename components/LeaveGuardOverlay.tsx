"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LEAVE_GUARD_EVT, type LeaveGuardDetail } from "@/lib/leave-guard";
import { hapticTap } from "@/lib/haptic";

/**
 * Global confirm-before-leave sheet for immersive flows.
 *
 * Listens to the `ink:leave-guard` event. Any top-bar tap or Cmd+K
 * result selection that happens while the user is inside a game /
 * lesson / room / duel fires this event with the intended href; we
 * intercept it, ask "really leave?", and only navigate after the
 * user explicitly taps "Leave".
 *
 * User: "在练习题或者游戏中，如果用户点击了上面的 Profile 选项，你
 * 是需要一个'确认退出'按钮的". A misclick on the avatar or streak
 * chip mid-round used to whisk you out of the game and lose
 * progress — the floor here patches that.
 *
 * Mounted once at root in app/layout.tsx. Headless until the event
 * fires.
 */
export default function LeaveGuardOverlay() {
  const router = useRouter();
  const [pending, setPending] = useState<LeaveGuardDetail | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onEvent = (e: Event) => {
      const ce = e as CustomEvent<LeaveGuardDetail>;
      if (!ce.detail?.href) return;
      setPending(ce.detail);
    };
    window.addEventListener(LEAVE_GUARD_EVT, onEvent as EventListener);
    return () => window.removeEventListener(LEAVE_GUARD_EVT, onEvent as EventListener);
  }, []);

  // ESC dismisses; tap-outside dismisses.
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPending(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  if (!pending) return null;

  const cancel = () => {
    hapticTap();
    setPending(null);
  };
  const confirm = () => {
    hapticTap();
    const href = pending.href;
    setPending(null);
    // Defer the actual navigation a tick so the sheet's exit
    // animation reads visually before the route change kicks in.
    setTimeout(() => {
      try {
        router.push(href);
      } catch {
        // Router push can throw on edge cases (cross-origin, etc.).
        // Fall back to a hard navigation rather than swallowing.
        if (typeof window !== "undefined") window.location.href = href;
      }
    }, 80);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm leaving"
      onClick={cancel}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 70,
        background: "rgba(15,18,28,0.55)",
        backdropFilter: "blur(2px)",
        display: "grid",
        placeItems: "center",
        padding: 20,
        animation: "leave-guard-bg 160ms ease-out both",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--surface)",
          borderRadius: 24,
          padding: "22px 22px 18px",
          maxWidth: 360,
          width: "100%",
          textAlign: "center",
          border: "1px solid var(--border)",
          boxShadow:
            "0 24px 60px -20px rgba(15,18,28,0.55), 0 6px 14px -5px rgba(15,18,28,0.18)",
          animation: "leave-guard-pop 220ms cubic-bezier(0.2, 0.9, 0.3, 1.1) both",
        }}
      >
        <div
          aria-hidden
          style={{
            fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
            fontWeight: 400,
            fontSize: 56,
            color: "var(--cinnabar-deep)",
            lineHeight: 1,
            marginBottom: 6,
            letterSpacing: "-0.04em",
          }}
        >
          离
        </div>
        <div
          style={{
            fontSize: 10,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            fontWeight: 800,
            color: "var(--cinnabar-deep)",
            marginBottom: 8,
          }}
        >
          Leave this page?
        </div>
        <p
          style={{
            fontSize: 14,
            color: "var(--muted-foreground)",
            lineHeight: 1.5,
            margin: "0 0 18px",
          }}
        >
          {pending.message ??
            "You're in the middle of something — leaving now will end this round and you'll lose unfinished progress."}
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={cancel}
            className="press w-full h-12 rounded-full text-white text-sm font-extrabold tracking-tight"
            style={{
              background: "var(--jade)",
              boxShadow: "0 4px 0 var(--jade-deep)",
            }}
          >
            Stay here
          </button>
          <button
            type="button"
            onClick={confirm}
            className="press w-full h-11 rounded-full text-sm font-bold"
            style={{
              background: "transparent",
              color: "var(--cinnabar-deep)",
            }}
          >
            Leave anyway
          </button>
        </div>
      </div>
      <style jsx>{`
        @keyframes leave-guard-bg {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes leave-guard-pop {
          from { opacity: 0; transform: translateY(8px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
