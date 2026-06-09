"use client";

import { useEffect, useState } from "react";

/**
 * Global "+N 金" toast — subscribes to `ink:wallet-earn` and pops a
 * small chip near the top of the screen whenever the user earns
 * coins. Used to be invisible: streak +10, game tap +3, lesson +15
 * all happened silently and the user only noticed if they walked
 * into /profile/vault.
 *
 * Mounted once at root in app/layout.tsx — fully headless from page
 * code's perspective. Coalesces rapid bursts (multiple earns within
 * 800ms get summed into one toast) so a game session with 5 quick
 * wins doesn't spam 5 toasts on top of each other.
 *
 * Avoids the floating Mò Mò button + bottom nav by anchoring TOP-
 * center; the safe-area inset keeps it off the Dynamic Island.
 */

type ToastState = {
  /** Re-keyed on every fresh toast so React restarts the animation. */
  key: number;
  amount: number;
};

const COALESCE_MS = 800;
const VISIBLE_MS = 2200;

export default function CoinEarnToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let pendingAmount = 0;
    let coalesceTimer: ReturnType<typeof setTimeout> | null = null;
    let dismissTimer: ReturnType<typeof setTimeout> | null = null;

    const flush = () => {
      coalesceTimer = null;
      if (pendingAmount <= 0) return;
      const amount = pendingAmount;
      pendingAmount = 0;
      setToast({ key: Date.now(), amount });
      if (dismissTimer) clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => setToast(null), VISIBLE_MS);
    };

    const onEarn = (e: Event) => {
      // Respect the lesson-done suppression flag — LessonSession sets
      // window.__inkSuppressCoinToast for ~4s after the round flips
      // to "done" so the in-page CoinRewardBurst chip is the only
      // visual. User: "the award card pop up before the lesson end
      // page pop up so make that different".
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if ((window as any).__inkSuppressCoinToast) return;
      } catch {}
      const ce = e as CustomEvent<{ amount: number }>;
      const inc = Math.max(0, Math.floor(ce.detail?.amount ?? 0));
      if (inc <= 0) return;
      pendingAmount += inc;
      // Coalesce rapid earns into one toast — eat 5 words in Word
      // Dragon and you get one "+5" instead of five "+1"s stacking.
      if (coalesceTimer) clearTimeout(coalesceTimer);
      coalesceTimer = setTimeout(flush, COALESCE_MS);
    };

    window.addEventListener("ink:wallet-earn", onEarn as EventListener);
    return () => {
      window.removeEventListener("ink:wallet-earn", onEarn as EventListener);
      if (coalesceTimer) clearTimeout(coalesceTimer);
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
        animation: "coin-toast 2.2s cubic-bezier(0.2, 0.8, 0.2, 1) both",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 16px 8px 8px",
          borderRadius: 999,
          background: "var(--cinnabar-soft)",
          border: "1px solid color-mix(in srgb, var(--cinnabar) 30%, transparent)",
          boxShadow: "0 12px 30px -10px rgba(192,57,43,0.35), 0 4px 8px -3px rgba(0,0,0,0.1)",
        }}
      >
        <span
          aria-hidden
          style={{
            display: "grid",
            placeItems: "center",
            width: 28,
            height: 28,
            borderRadius: 999,
            background: "var(--cinnabar)",
            color: "#fff",
            fontFamily: "var(--font-hanzi-sans), 'PingFang SC', sans-serif",
            fontSize: 14,
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          金
        </span>
        <span
          style={{
            fontSize: 16,
            fontWeight: 800,
            color: "var(--cinnabar-deep)",
            fontVariantNumeric: "tabular-nums",
            letterSpacing: "-0.01em",
            lineHeight: 1,
          }}
        >
          +{toast.amount}
        </span>
      </div>
      <style jsx>{`
        @keyframes coin-toast {
          0%   { opacity: 0; transform: translate(-50%, -8px) scale(0.9); }
          12%  { opacity: 1; transform: translate(-50%, 0)    scale(1.04); }
          22%  { transform: translate(-50%, 0) scale(1); }
          82%  { opacity: 1; transform: translate(-50%, 0) scale(1); }
          100% { opacity: 0; transform: translate(-50%, -6px) scale(0.96); }
        }
      `}</style>
    </div>
  );
}
