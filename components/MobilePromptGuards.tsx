"use client";

import { useEffect, useState } from "react";

/**
 * Two small prompts that run quietly at the bottom of the app shell:
 *
 *  • LandscapeHint     — Ink is portrait-only. When a phone user
 *                        rotates to landscape every grid breaks. Show
 *                        a full-screen "请竖屏使用" curtain so the
 *                        broken layout never reaches them.
 *
 *  • InstallToHomeHint — One-time tip telling iPhone Safari users
 *                        they can add Ink to the Home Screen. We
 *                        only show it on iPhone + visiting through
 *                        Safari (not already standalone) + only
 *                        once per device (sessionStorage flag).
 *
 * Both are headless — mount once at root.
 */

export default function MobilePromptGuards() {
  return (
    <>
      <LandscapeHint />
      <InstallToHomeHint />
    </>
  );
}

// ─── Landscape curtain ─────────────────────────────────────────────

function LandscapeHint() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const check = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isSmall = Math.min(w, h) < 640;
      const landscape = w > h;
      // Only show on phone-sized landscape. Tablet / desktop are fine.
      setShow(isSmall && landscape);
    };
    check();
    window.addEventListener("resize", check);
    window.addEventListener("orientationchange", check);
    return () => {
      window.removeEventListener("resize", check);
      window.removeEventListener("orientationchange", check);
    };
  }, []);

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rotate to portrait"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "var(--background)",
        display: "grid",
        placeItems: "center",
        padding: 24,
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: 320 }}>
        <div
          aria-hidden
          style={{
            fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
            fontSize: 120,
            lineHeight: 1,
            color: "var(--cinnabar)",
            opacity: 0.4,
            marginBottom: 12,
          }}
        >
          竖
        </div>
        <div style={{ fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, color: "var(--muted-foreground)", marginBottom: 8 }}>
          Please rotate
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", margin: "0 0 8px" }}>
          Ink is portrait-only.
        </h2>
        <p style={{ fontSize: 14, color: "var(--muted-foreground)", lineHeight: 1.55, margin: 0 }}>
          Turn your phone upright and we&apos;ll continue.
        </p>
      </div>
    </div>
  );
}

// ─── iOS install hint ──────────────────────────────────────────────

const INSTALL_DISMISS_KEY = "ink.install-hint-dismissed.v1";

function isIPhoneSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  // iPhone-only — iPads have their own install path and most iPad users are at home with Safari.
  if (!/iPhone/.test(ua)) return false;
  // Skip Chrome / Edge / Firefox on iOS — they all show "CriOS" / "EdgiOS" / "FxiOS"
  if (/CriOS|EdgiOS|FxiOS|OPiOS/.test(ua)) return false;
  return true;
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  // iOS: window.navigator.standalone
  // Other PWAs: matchMedia('(display-mode: standalone)')
  const navAny = window.navigator as Navigator & { standalone?: boolean };
  if (navAny.standalone) return true;
  try {
    return window.matchMedia("(display-mode: standalone)").matches;
  } catch {
    return false;
  }
}

function InstallToHomeHint() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isIPhoneSafari()) return;
    if (isStandalone()) return;
    try {
      if (window.localStorage.getItem(INSTALL_DISMISS_KEY)) return;
    } catch {}
    // Give the user 6 seconds to land + look around before nagging.
    const t = setTimeout(() => setShow(true), 6000);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => {
    try { window.localStorage.setItem(INSTALL_DISMISS_KEY, "1"); } catch {}
    setShow(false);
  };

  if (!show) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        left: 12,
        right: 12,
        bottom: "calc(env(safe-area-inset-bottom, 0px) + 88px)",
        zIndex: 35,
        animation: "install-hint-in 320ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
      }}
    >
      <div
        style={{
          margin: "0 auto",
          maxWidth: 380,
          background: "var(--foreground)",
          color: "var(--background)",
          borderRadius: 22,
          padding: "14px 14px 14px 16px",
          display: "flex",
          alignItems: "center",
          gap: 12,
          boxShadow: "0 18px 36px -12px rgba(13,17,36,0.5), 0 4px 10px -4px rgba(13,17,36,0.25)",
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: "-0.01em", marginBottom: 2 }}>
            Add Ink to your Home Screen
          </div>
          <div style={{ fontSize: 11, opacity: 0.75, lineHeight: 1.4 }}>
            Tap <span style={{ fontWeight: 800 }}>Share</span> → <span style={{ fontWeight: 800 }}>Add to Home Screen</span>. Runs like a real app.
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          style={{
            display: "grid",
            placeItems: "center",
            width: 28,
            height: 28,
            borderRadius: 999,
            background: "rgba(255,255,255,0.1)",
            color: "currentColor",
            border: "none",
            fontSize: 14,
            cursor: "pointer",
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          ✕
        </button>
      </div>
      <style jsx>{`
        @keyframes install-hint-in {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
