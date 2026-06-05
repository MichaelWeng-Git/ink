"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import HomeLogo from "@/components/HomeLogo";

// Same 4 destinations as BottomTabBar — vertical version for desktop.
// Duolingo-style: fixed left rail, tappable rows with icon + label.
// All tabs share the same active tint — keeps the navigation reading as one
// product, not four. (See globals.css for the breeze palette.)
const TINT = {
  color: "var(--breeze-deep)",
  soft: "var(--breeze-soft)",
  shadow: "var(--breeze)",
};

const TABS: {
  href: string;
  hanzi: string;
  label: string;
  matches: string[];
}[] = [
  {
    href: "/today",
    hanzi: "学",
    label: "Learn",
    matches: ["/today", "/grade", "/decks", "/stories", "/read", "/news"],
  },
  {
    href: "/practice",
    hanzi: "练",
    label: "Practice",
    matches: ["/practice", "/scenarios", "/work", "/write"],
  },
  {
    href: "/game",
    hanzi: "戏",
    label: "Game",
    matches: ["/game", "/duel", "/room", "/challenge", "/lab"],
  },
  {
    href: "/momo",
    hanzi: "墨",
    label: "Mò Mò",
    matches: ["/momo", "/chat"],
  },
];

function isActive(pathname: string | null, t: (typeof TABS)[number]): boolean {
  if (!pathname) return false;
  if (pathname === t.href) return true;
  return t.matches.some(
    (m) => pathname === m || pathname.startsWith(m + "/"),
  );
}

/**
 * Fixed left sidebar (desktop only). Replaces the top HeaderNav.
 * Width: w-56 (224px). Anchored to the left edge of the viewport.
 */
export default function SideNav() {
  const pathname = usePathname();

  // The root "/" is the marketing landing — show its own nav, hide the app
  // chrome. Same for /login (clean focused sign-in flow) and /privacy and
  // /terms (legal pages don't need the in-app sidebar competing for space).
  const isMarketingChrome =
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/privacy" ||
    pathname === "/terms";
  if (isMarketingChrome) return null;

  return (
    <aside
      className="hidden md:flex fixed top-0 left-0 bottom-0 w-56 flex-col border-r border-border bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 z-30"
      aria-label="Primary"
      style={{
        boxShadow:
          "inset 0 24px 48px -32px color-mix(in oklab, var(--foreground) 12%, transparent), 4px 0 24px -16px color-mix(in oklab, var(--foreground) 14%, transparent)",
      }}
    >
      {/* Just the logo. The old "Bronze · Silver · etc" tier badge here
          was vanity decoration — the user's rank already shows in the
          /game rank strip and in /profile. Cutting it gives the sidebar
          a calmer head, like Linear / Things. */}
      <div className="px-4 py-5">
        <HomeLogo />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        {TABS.map((t) => {
          const active = isActive(pathname, t);
          return (
            <Link
              key={t.href}
              href={t.href}
              className="relative flex items-center gap-3 px-2 py-2 rounded-2xl transition-colors group"
              style={{
                background: active ? TINT.soft : "transparent",
                color: active ? TINT.color : undefined,
              }}
            >
              {/* Hanzi seal block — colored when active, neutral outline when not */}
              <span
                aria-hidden
                className="font-hanzi grid place-items-center w-10 h-10 rounded-xl text-xl leading-none select-none transition-all group-hover:-rotate-3"
                style={{
                  fontWeight: 700,
                  background: active ? TINT.shadow : "var(--surface)",
                  color: active ? "white" : "var(--muted-foreground)",
                  border: active ? "none" : "1.5px solid var(--border)",
                  boxShadow: active
                    ? `0 5px 9px -3px ${TINT.color}`
                    : "0 1px 0 var(--border)",
                }}
              >
                {t.hanzi}
              </span>
              <span
                className="text-[15px] font-extrabold tracking-tight"
                style={{
                  color: active
                    ? TINT.color
                    : "var(--muted-foreground)",
                }}
              >
                {t.label}
              </span>
              {active && (
                <span
                  aria-hidden
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
                  style={{ background: TINT.shadow }}
                />
              )}
            </Link>
          );
        })}

      </nav>

    </aside>
  );
}

