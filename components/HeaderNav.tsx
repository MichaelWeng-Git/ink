"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Matches BottomTabBar 1:1 so users feel the same product on phone and desktop.
const ITEMS = [
  { href: "/today",    hanzi: "学", label: "Learn",    matches: ["/today", "/grade", "/decks", "/stories", "/scenarios", "/read"] },
  { href: "/practice", hanzi: "练", label: "Practice", matches: ["/practice", "/challenge", "/duel", "/room", "/lab"] },
  { href: "/momo",     hanzi: "墨", label: "Mò Mò",    matches: ["/momo", "/chat"] },
  { href: "/profile",  hanzi: "我", label: "Me",       matches: ["/profile", "/words", "/mistakes", "/leaderboard", "/settings", "/write"] },
];

function isActive(pathname: string | null, item: (typeof ITEMS)[number]): boolean {
  if (!pathname) return false;
  if (pathname === item.href) return true;
  return item.matches.some(
    (m) => pathname === m || pathname.startsWith(m + "/"),
  );
}

export default function HeaderNav() {
  const pathname = usePathname();

  return (
    <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
      {ITEMS.map((it) => {
        const active = isActive(pathname, it);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold tracking-tight transition-colors ${
              active
                ? "text-breeze-deep"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
            style={
              active
                ? {
                    background:
                      "color-mix(in oklab, var(--breeze) 14%, transparent)",
                  }
                : undefined
            }
          >
            <span
              aria-hidden
              className="font-hanzi text-base leading-none"
              style={{ fontWeight: 700 }}
            >
              {it.hanzi}
            </span>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
