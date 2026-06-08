"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isOnboarded } from "@/lib/onboarding";
import { isImmersiveRoute } from "@/lib/immersive";
import { requestNavigation } from "@/lib/leave-guard";
import { usePathname } from "next/navigation";

/**
 * Top-bar brand mark. Was a cinnabar-red square with `墨` in the OLD
 * (now-removed) Noto Serif font — left-over from the pre-redesign
 * palette. User caught it: "左上角那个 logo 还是没有变". Now matches
 * the rest of the brand identity: cream tile + paper-night calligraphic
 * 墨 (Ma Shan Zheng via --font-hanzi-script) + Ink wordmark.
 */
export default function HomeLogo() {
  const pathname = usePathname();
  const [href, setHref] = useState("/");

  useEffect(() => {
    setHref(isOnboarded() ? "/today" : "/");
    const handler = () => setHref(isOnboarded() ? "/today" : "/");
    window.addEventListener("ink:onboarding", handler);
    return () => window.removeEventListener("ink:onboarding", handler);
  }, []);

  // Inside a game / lesson / room / duel, intercept the click so a
  // mis-tap on the logo doesn't whisk the user out mid-round. The
  // LeaveGuardOverlay listens for the `ink:leave-guard` event we
  // dispatch via requestNavigation().
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isImmersiveRoute(pathname)) return;
    e.preventDefault();
    requestNavigation(href);
  };

  return (
    <Link href={href} onClick={onClick} className="group flex items-center gap-2.5">
      <span
        className="grid place-items-center w-9 h-9 rounded-2xl group-hover:rotate-[-4deg] transition-transform"
        style={{
          background: "#f5efde",
          color: "#2a2942",
          fontFamily:
            "MaShanZheng, var(--font-hanzi-script), 'STKaiti', 'Kaiti SC', serif",
          fontSize: 22,
          fontWeight: 400,
          lineHeight: 1,
          letterSpacing: "-0.04em",
          // Heavier shadow per user "可以再加重一点". Combines a hard
          // ledge underneath (paper-night, like the brand buttons) +
          // a soft drop for elevation off the toolbar.
          boxShadow:
            "0 3px 0 var(--foreground), 0 6px 12px -4px rgba(13, 17, 36, 0.35)",
        }}
      >
        墨
      </span>
      <span className="font-extrabold tracking-tight text-[17px]">Ink</span>
    </Link>
  );
}
