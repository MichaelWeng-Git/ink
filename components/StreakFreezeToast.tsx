"use client";

import { useEffect, useState } from "react";

/**
 * Global "streak saved by a freeze!" toast.
 *
 * Subscribes to `ink:streak-freeze-used` (lib/streak.ts fires this
 * inside applyPendingFreezes when it consumes one or more cards to
 * patch a missed day). Pops a small chip near the top of the screen
 * so the user knows their freeze actually did something. Until now
 * freezes were applied silently and the user had no idea why their
 * streak was still alive.
 *
 * Mounted once at root in app/layout.tsx, headless from page code's
 * perspective. Coalesces multi-day patches into ONE toast ("Saved
 * your 7-day streak — 2 freezes used").
 */

type ToastState = {
  key: number;
  used: number;
  remaining: number;
};

export default function StreakFreezeToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let dismissTimer: ReturnType<typeof setTimeout> | null = null;

    const onFreeze = (e: Event) => {
      const ce = e as CustomEvent<{ count: number; remaining: number }>;
      const used = Math.max(1, Math.floor(ce.detail?.count ?? 1));
      const remaining = Math.max(0, Math.floor(ce.detail?.remaining ?? 0));
      setToast({ key: Date.now(), used, remaining });
      if (dismissTimer) clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => setToast(null), 4200);
    };

    window.addEventListener("ink:streak-freeze-used", onFreeze as EventListener);
    return () => {
      window.removeEventListener(
        "ink:streak-freeze-used",
        onFreeze as EventListener,
      );
      if (dismissTimer) clearTimeout(dismissTimer);
    };
  }, []);

  if (!toast) return null;

  return (
    <div
      key={toast.key}
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        top: "calc(env(safe-area-inset-top, 0px) + 64px)",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 60,
        pointerEvents: "none",
        animation: "freeze-toast 4.2s cubic-bezier(0.2, 0.8, 0.2, 1) both",
        maxWidth: "calc(100vw - 32px)",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 18px 10px 10px",
          borderRadius: 999,
          background: "var(--breeze-soft)",
          border:
            "1px solid color-mix(in srgb, var(--breeze-deep) 30%, transparent)",
          boxShadow:
            "0 12px 30px -10px rgba(53,122,189,0.35), 0 4px 8px -3px rgba(0,0,0,0.08)",
        }}
      >
        <span
          aria-hidden
          style={{
            display: "grid",
            placeItems: "center",
            width: 34,
            height: 34,
            borderRadius: 999,
            background: "var(--breeze-deep)",
            color: "#fff",
            fontFamily:
              "var(--font-hanzi-sans), 'PingFang SC', sans-serif",
            fontSize: 18,
            fontWeight: 800,
            lineHeight: 1,
          }}
        >
          冻
        </span>
        <div
          style={{
            fontSize: 13,
            fontWeight: 800,
            color: "var(--breeze-deep)",
            lineHeight: 1.3,
            letterSpacing: "-0.01em",
          }}
        >
          <div>
            Streak saved
            {toast.used > 1 ? ` × ${toast.used}` : ""}!
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.8 }}>
            {toast.remaining} freeze{toast.remaining === 1 ? "" : "s"} left
          </div>
        </div>
      </div>
      <style jsx>{`
        @keyframes freeze-toast {
          0%   { opacity: 0; transform: translate(-50%, -10px) scale(0.9); }
          8%   { opacity: 1; transform: translate(-50%, 0)     scale(1.04); }
          16%  { transform: translate(-50%, 0) scale(1); }
          90%  { opacity: 1; transform: translate(-50%, 0) scale(1); }
          100% { opacity: 0; transform: translate(-50%, -6px) scale(0.96); }
        }
      `}</style>
    </div>
  );
}
