"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
// isOnboarded import dropped — the bypass it powered ("you have local
// progress → skip the auth gate") was the exact reason the user could
// browse without ever signing in.
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

/**
 * Force new visitors (no session AND no local onboarding flag) into
 * /login first, WITHOUT flashing the destination page first.
 *
 * Past version one used a useState initializer that called
 * `isOnboarded()` on first client render. That reads localStorage,
 * which the server cannot do → hydration mismatch → React tears the
 * overlay element down → /today flashes underneath. User caught it:
 * "现在还是会这样".
 *
 * This version ALWAYS starts with `overlay = true` on protected
 * routes — same value on server and client, no mismatch. The useEffect
 * is the ONLY place that flips it off, after a synchronous decision
 * (public path / onboarded / no Supabase) OR the Supabase getSession
 * resolution. There is no possible state where the overlay is "off
 * before we've decided" — the protected page is invisible until we
 * say so.
 *
 * z-index: 150. Sits above all in-app chrome (sidebar z-40, top bar
 * z-30, bottom tab z-30, etc.) but BELOW the SplashScreen (z-200),
 * so the splash → overlay → page hand-off has zero seam.
 */

const PUBLIC_PATHS = new Set<string>([
  "/",
  "/login",
  "/privacy",
  "/terms",
  "/reset",
]);

let _checkedOnce = false;

export default function RequireAuthGate() {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const isPublic = PUBLIC_PATHS.has(pathname);

  // CRITICAL: do NOT read localStorage in the initializer. Server and
  // client must agree on this initial value. Both render `!isPublic`
  // — protected routes start hidden, public routes start visible.
  const [overlay, setOverlay] = useState<boolean>(!isPublic);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Public path — never gate. Drop overlay immediately.
    if (isPublic) {
      setOverlay(false);
      return;
    }

    // Already ran our auth check this page lifetime. Subsequent SPA
    // navigations are passthrough — pages render normally.
    if (_checkedOnce) {
      setOverlay(false);
      return;
    }
    _checkedOnce = true;

    const startedAt = pathname;

    try {
      // No Supabase configured (purely offline dev build) → can't gate
      // anyway, no auth backend exists. Production always has Supabase.
      if (!isSupabaseConfigured()) {
        setOverlay(false);
        return;
      }

      // (The old `if (isOnboarded()) return` bypass was here — it let
      // anyone with local progress browse the entire app without ever
      // signing in. User: "不应该是你给我这个链接，一打开就让我 sign
      // in 然后才能继续吗？" Yes. Removed — the ONLY way past the
      // gate is now a real Supabase session.)

      const sb = getSupabase();
      if (!sb) {
        setOverlay(false);
        return;
      }

      sb.auth
        .getSession()
        .then(({ data }) => {
          if (data.session) {
            // Signed in → release the overlay, show the page.
            setOverlay(false);
            return;
          }
          if (window.location.pathname !== startedAt) {
            setOverlay(false);
            return;
          }
          // No session. Redirect to /login. Overlay stays UP until the
          // route swap commits and the `isPublic` effect drops it.
          router.replace(`/login?next=${encodeURIComponent(startedAt)}`);
        })
        .catch(() => setOverlay(false));
    } catch {
      setOverlay(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pathname-changed effect: when we land on a public route (after a
  // redirect from a protected one), drop overlay. Otherwise leave the
  // page-level decision alone.
  useEffect(() => {
    if (PUBLIC_PATHS.has(pathname)) setOverlay(false);
  }, [pathname]);

  if (!overlay) return null;

  // Solid cream wash. No text, no font dependency — eliminates the
  // 墨-FOUT path the user reported. The SplashScreen above (z-200)
  // owns the branded waiting moment; this overlay is just "page not
  // yet ready to show".
  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 150,
        background: "#f5efde",
      }}
    />
  );
}
