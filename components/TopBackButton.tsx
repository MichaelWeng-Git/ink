"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Global "← back" control for the top bar / mobile header. Goes to the
 * exact previous page (router.back()). Hidden on the root tab pages
 * (Learn/Practice/Game/Mò Mò) — those are top-level destinations you
 * reach from the nav, not pages you "came from" — and hidden when there
 * is no in-app history to go back to.
 */
const ROOT_TABS = new Set(["/today", "/practice", "/game", "/momo"]);

export default function TopBackButton() {
  const router = useRouter();
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hasHistory = typeof window !== "undefined" && window.history.length > 2;
    setShow(hasHistory && !ROOT_TABS.has(pathname ?? ""));
  }, [pathname]);

  if (!show) return null;

  return (
    <button
      type="button"
      onClick={() => router.back()}
      aria-label="Back"
      title="Back"
      className="press grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </button>
  );
}
