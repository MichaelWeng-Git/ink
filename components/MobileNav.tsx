"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Primary destinations live in the BottomTabBar now. The hamburger holds the
// long tail: extra learning surfaces, the daily challenge, news, etc.
const SECONDARY = [
  { href: "/profile",     label: "Me" },
  { href: "/read",        label: "Read" },
  { href: "/write",       label: "Write" },
  { href: "/write/diary", label: "Diary" },
  // 老王's shop — the "经营店铺" scenario game the user thought we'd
  // cut. Surfacing it in the hamburger so it has at least one
  // discoverable entry point until it gets its own home on /game.
  { href: "/work",        label: "Shop · 打工" },
  { href: "/momo/diary",  label: "Mò Mò's diary" },
  { href: "/news",        label: "News" },
  { href: "/mistakes",    label: "Mistakes" },
  { href: "/settings",    label: "Settings" },
  { href: "/changelog",   label: "Changelog" },
  { href: "/about",       label: "About" },
];

export default function MobileNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="md:hidden grid place-items-center w-9 h-9 rounded-xl text-foreground hover:bg-muted transition-colors"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
      >
        {open ? (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        )}
      </button>

      {open && (
        <div
          className={cn(
            "md:hidden fixed left-0 right-0 z-30 bg-background fade-in",
          )}
          style={{ top: "3.5rem", height: "calc(100vh - 3.5rem)" }}
        >
          <nav className="flex flex-col p-4 gap-1">
            <div className="mb-1 px-4 text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold">
              More · 更多
            </div>
            {SECONDARY.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="px-4 py-3 rounded-xl text-base font-bold text-foreground hover:bg-muted transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
