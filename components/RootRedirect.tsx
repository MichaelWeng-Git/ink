"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isOnboarded } from "@/lib/onboarding";

/**
 * Root redirect — `/` no longer shows a marketing landing page.
 *
 * A returning/onboarded learner goes straight to /today; everyone else
 * lands on /login. This matches the installed PWA, which already opens
 * on the app (start_url: /today → auth gate → /login when signed out).
 *
 * While deciding we paint a neutral cream screen with the 墨 mark — the
 * SAME look as the splash/launch image — so there's never a flash of
 * marketing content before the redirect fires.
 */
export default function RootRedirect() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;
    // isOnboarded() is a synchronous localStorage check — "has this
    // person used Ink before". If yes, /today (its own auth gate will
    // bounce to /login if the session has since expired). If no, go
    // straight to login.
    router.replace(isOnboarded() ? "/today" : "/login");
  }, [router]);

  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        background: "#f5efde",
        display: "grid",
        placeItems: "center",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontSize: 88,
          fontWeight: 400,
          color: "#2a2942",
          lineHeight: 1,
        }}
      >
        墨
      </div>
    </div>
  );
}
