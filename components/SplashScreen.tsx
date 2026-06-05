"use client";

import { useEffect, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import MoMark from "@/components/MoMark";

/**
 * Duolingo-style splash screen — shown for ~1.2s on every fresh session.
 * Big cinnabar brand mark + mascot, then dissolves to reveal the page.
 *
 * Gate: sessionStorage. Stays out of the way for SPA navigations within
 * the same tab, but shows again on every cold launch (close-and-reopen
 * the PWA, hard refresh, new tab). Matches the Duolingo "Hi I'm Duo"
 * splash that anchors every app open.
 *
 * Why useState + setTimeout, not CSS animation alone: the splash needs
 * to actually unmount so it doesn't capture taps after fading. CSS
 * `display:none after animation` is fiddly across browsers; a simple
 * setTimeout → unmount is bulletproof.
 */

const SESSION_KEY = "ink.splash.shown";
// Shortened from 1300→800ms after user said "前面黑屏有点多". Even with
// the splash showing, ANY wait at app launch reads as "loading". 800ms
// is the sweet spot: long enough to register the brand, short enough
// to feel snappy. The fade is just 200ms now (was 280).
const SHOW_MS = 800;
const FADE_MS = 200;

export default function SplashScreen() {
  // CRITICAL: default to OPEN on SSR too. The earlier
  // `typeof window === "undefined" → return false` made the server
  // ship HTML with NO splash; the browser painted /today instantly,
  // THEN JS hydrated and pushed the splash on top. Visible order to
  // the user: /today → splash → /login. Wrong direction.
  //
  // By defaulting open=true on SSR, the initial HTML already contains
  // the full-screen z-200 splash overlay — so the FIRST thing painted
  // (before any JS even loads) is the brand. The client then hydrates
  // and decides whether to actually keep it (new session) or close it
  // immediately (returning visitor with sessionStorage flag).
  //
  // For returning visitors, this means a 1-frame "splash → page" flash,
  // which is acceptable brand visibility. For new visitors, the splash
  // covers the entire redirect dance (no /today flash before /login).
  const [open, setOpen] = useState(() => {
    if (typeof window === "undefined") return true; // SSR: always show
    try {
      return window.sessionStorage.getItem(SESSION_KEY) !== "1";
    } catch {
      return true;
    }
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!open) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {}
    const fade = window.setTimeout(() => setFading(true), SHOW_MS - FADE_MS);
    const close = window.setTimeout(() => setOpen(false), SHOW_MS);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(close);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      aria-hidden
      // EVERY positioning / layout property is inline so the splash
      // covers the page the literal instant HTML is parsed — BEFORE
      // any CSS bundle (Tailwind, globals.css) finishes loading.
      // Previously used `className="fixed inset-0 z-[200] flex ..."`
      // and on slow/cold loads (PWA cold open especially) those
      // classes weren't yet applied for ~1 frame, so the splash sat
      // inline at top-of-page while /today peeked through below.
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 200,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#f5efde",
        opacity: fading ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-out`,
        pointerEvents: "none",
      }}
    >
      {/* Big cinnabar 墨 brand glyph. Hard-coded hex colors + system
          serif fallback so this renders correctly even without our
          CSS file loaded — same reason as the inline positioning
          above. */}
      {/* Hardcoded SVG path — renders correctly from the very first
          frame, no font-loading race. Previously used inline text
          with a MaShanZheng fontFamily; during cold load the font
          wasn't yet downloaded and the browser briefly painted 墨
          in system Kaiti / PingFang before swapping. User caught
          this: "刚进网站时显示的还是最原始的字体". SVG path is the
          only fix that's robust against ALL load conditions. */}
      <div
        style={{
          marginBottom: 24,
          animation: "splash-breathe 1.3s ease-in-out infinite",
        }}
      >
        <MoMark size={180} color="#2a2942" />
      </div>

      {/* Mascot — fades in after a beat */}
      <div
        style={{
          animation: "splash-buddy-in 700ms 200ms cubic-bezier(0.2, 1.4, 0.3, 1) both",
        }}
      >
        <InkBuddy size={64} mood="wave" tint="#2a2942" />
      </div>

      <div
        style={{
          marginTop: 20,
          fontSize: 11,
          textTransform: "uppercase",
          letterSpacing: "0.32em",
          fontWeight: 800,
          color: "#7a6f56",
          opacity: 0.7,
          animation: "splash-buddy-in 700ms 350ms cubic-bezier(0.2, 1.4, 0.3, 1) both",
        }}
      >
        Ink · 学中文
      </div>

      <style jsx>{`
        @keyframes splash-breathe {
          0%, 100% { transform: scale(1) translateY(0); }
          50%      { transform: scale(1.03) translateY(-2px); }
        }
        @keyframes splash-buddy-in {
          from { opacity: 0; transform: translateY(12px) scale(0.92); }
          to   { opacity: 1; transform: translateY(0)   scale(1); }
        }
      `}</style>
    </div>
  );
}
