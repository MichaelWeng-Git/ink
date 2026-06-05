"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import MomoChat from "@/components/MomoChat";

/**
 * Bottom-right Mò Mò button. Click → opens a floating chat panel right there,
 * without navigating away from the current page. A small ↗ link inside the
 * panel can promote to the full-screen /momo page.
 */
export default function MomoFloatingButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Hide on /momo (would fight itself), marketing/legal, AND every
  // primary nav page. The floating bubble used to appear on Today,
  // Practice, Game, Profile, Mistakes — all of which already give
  // first-class access to Mò Mò via sidebar / tab bar. It was pure
  // chrome noise. Now it only surfaces in lesson/reading contexts
  // where a tutor on hand actually helps.
  if (pathname?.startsWith("/momo")) return null;
  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/privacy" ||
    pathname === "/terms"
  )
    return null;
  const isPrimaryNavPage =
    pathname === "/today" ||
    pathname === "/practice" ||
    pathname === "/game" ||
    pathname === "/profile" ||
    pathname === "/settings" ||
    pathname === "/mistakes" ||
    pathname === "/words" ||
    pathname?.startsWith("/game/");
  if (isPrimaryNavPage) return null;

  return (
    <>
      {/* Compact launcher button (hidden while panel is open).
          Mobile uses the BottomTabBar's Mò Mò tab instead — desktop keeps
          this floating shortcut. */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Talk to Mò Mò"
          className="hidden md:grid group fixed bottom-6 right-6 z-40 place-items-center rounded-full transition-all duration-200 active:translate-y-1 hover:scale-105"
          style={{
            width: 64,
            height: 64,
            background: "var(--surface)",
            border: "2px solid var(--border)",
            boxShadow: "0 8px 18px -6px var(--sky-deep), 0 12px 24px -10px rgba(72,127,168,0.4), inset 0 1px 0 rgba(255,255,255,0.6)",
          }}
        >
          <InkBuddy size={44} mood="wave" tint="var(--sky)" />
          {/* Hover tooltip */}
          <span
            className="absolute right-[72px] top-1/2 -translate-y-1/2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-full bg-foreground text-background px-3 py-1.5 text-xs font-bold"
            style={{ boxShadow: "0 4px 12px -4px rgba(0,0,0,0.18)" }}
          >
            Talk to Mò Mò
            <span
              aria-hidden
              className="absolute left-full top-1/2 -translate-y-1/2 border-y-[5px] border-y-transparent border-l-[6px]"
              style={{ borderLeftColor: "var(--foreground)" }}
            />
          </span>
        </button>
      )}

      {/* Floating chat panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Talk to Mò Mò"
          className="fixed z-50 flex flex-col bg-background border-2 border-border rounded-3xl overflow-hidden
            bottom-3 right-3 left-3 max-h-[calc(100vh-24px)]
            sm:left-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:h-[640px] sm:max-h-[calc(100vh-48px)]"
          style={{
            boxShadow: "0 16px 40px -14px rgba(0,0,0,0.28), 0 6px 14px -5px rgba(0,0,0,0.12)",
          }}
        >
          {/* Tiny top bar — full-screen link + close */}
          <div className="flex items-center justify-between px-3 pt-3 pb-1 shrink-0">
            <Link
              href="/momo"
              className="inline-flex items-center gap-1 px-2 h-8 rounded-full text-[11px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground hover:bg-muted font-bold transition-colors"
              title="Open full-screen"
            >
              ↗ Full
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-xl"
            >
              ✕
            </button>
          </div>

          {/* Chat fills the rest */}
          <div className="flex-1 min-h-0 px-4 pb-4">
            <MomoChat compact />
          </div>
        </div>
      )}
    </>
  );
}
