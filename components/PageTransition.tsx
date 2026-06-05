"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Lightweight per-route fade/slide. App Router renders the new page
 * instantly with no transition — which felt teleport-y to the user
 * ("点进去后好像什么都没发生"). We wrap children in a div keyed on
 * pathname; when the path changes, React remounts the subtree and our
 * CSS keyframe replays.
 *
 * Why not Next's built-in View Transitions API? It still needs
 * `unstable_ViewTransition` in Next 16 and requires browser support
 * checks. A keyed remount + a 280ms `pt-enter` animation gives us a
 * consistent feel across all routes, including Safari iOS.
 *
 * Subtle on purpose — Duolingo-style snappiness, not a long swipe.
 *
 * We avoid running on the very first mount so the initial paint of
 * the page doesn't double-animate with the page's own `fade-up`.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const firstRef = useRef(true);
  const [animKey, setAnimKey] = useState(pathname ?? "");

  useEffect(() => {
    if (firstRef.current) {
      firstRef.current = false;
      return;
    }
    setAnimKey(pathname ?? "");
  }, [pathname]);

  return (
    <div key={animKey} className={firstRef.current ? undefined : "pt-enter"}>
      {children}
    </div>
  );
}
