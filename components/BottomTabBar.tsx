"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Same 4 destinations as HeaderNav — bottom-anchored on mobile.
// Hanzi seal + tiny English label, breeze accent on the active tab.
// All tabs share the same active tint — see SideNav for the rationale.
const ACTIVE = "var(--breeze-deep)";

const TABS = [
  { href: "/today",    hanzi: "学", label: "Learn",    color: ACTIVE, matches: ["/today", "/grade", "/decks", "/stories", "/read", "/news"] },
  { href: "/practice", hanzi: "练", label: "Practice", color: ACTIVE, matches: ["/practice", "/scenarios", "/work", "/write"] },
  { href: "/game",     hanzi: "戏", label: "Game",     color: ACTIVE, matches: ["/game", "/duel", "/room", "/challenge", "/lab"] },
  { href: "/momo",     hanzi: "墨", label: "Mò Mò",    color: ACTIVE, matches: ["/momo", "/chat"] },
];

function isActive(pathname: string | null, tab: (typeof TABS)[number]): boolean {
  if (!pathname) return false;
  if (pathname === tab.href) return true;
  return tab.matches.some(
    (m) => pathname === m || pathname.startsWith(m + "/"),
  );
}

export default function BottomTabBar() {
  const pathname = usePathname();

  // Hide on marketing / focused-flow pages — and any immersive flow
  // where bottom-nav chrome would compete with the flow's own bottom
  // bar (lesson Check button, duel result drawer, etc.).
  const isMarketingChrome =
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/privacy" ||
    pathname === "/terms";
  // Lesson player and other immersive flows manage their own bottom
  // chrome — drop the tab bar there. `/grade/<n>` is just a lesson
  // list, so it keeps the tab bar; only `/grade/<n>/<lesson>` is
  // immersive.
  const segs = (pathname ?? "").split("/").filter(Boolean);
  const isFullscreenFlow =
    !!pathname && (
      pathname.startsWith("/lesson/") ||
      pathname.startsWith("/room/") ||
      (pathname.startsWith("/grade/") && segs.length >= 3) ||
      // /duel and /duel/* are both fullscreen — the duel UI uses
      // 100dvh and was getting cut by the floating tab bar overlay,
      // forcing the user to scroll to see their hand.
      pathname.startsWith("/duel") ||
      // /ink-rumble has a sticky action bar at the bottom; the floating
      // tab bar would stack over the Attack button.
      pathname.startsWith("/ink-rumble") ||
      // Mini-games at /game/<slug> own their own UI (TikTok feed, Snake
      // canvas, Idiom card stack, etc.) and provide their own Back. The
      // floating tab bar would either cover their content or — for the
      // dark Meme feed — leak the page background into a stripe under
      // the nav ("背景颜色都渗透到旁边的功能条里了"). Hide it.
      pathname === "/game/chinese-memes" ||
      pathname === "/game/word-dragon" ||
      pathname === "/game/idiom-fill" ||
      pathname === "/game/tone-sleuth" ||
      pathname === "/game/brain-teaser"
    );
  // User feedback: "出现 mo 这个动画页面的时候，它前一秒都会重度闪烁
  // 下面那个功能条". Root cause: returning `null` UNMOUNTS the nav, so
  // during SPA transitions there's a window where the old page is
  // still painting, pathname has updated, and the bar visibly snaps
  // out of existence before the new page lands. Keep the nav MOUNTED
  // and toggle `visibility + opacity` instead — same screen real-
  // estate, no flicker on cross-route transitions.
  const hidden = isMarketingChrome || isFullscreenFlow;

  return (
    <nav
      aria-label="Primary"
      // User redirected again: "我最下面这个还是要悬空的". Restore the
      // floating capsule — sits ABOVE the home indicator with breathing
      // room, doesn't touch the screen edge. The thickness now comes
      // from the inner `py-3.5` (top + bottom symmetric internal
      // padding), not from extending into the safe area.
      className="md:hidden fixed left-0 right-0 z-30 px-4 pointer-events-none"
      style={{
        bottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)",
        opacity: hidden ? 0 : 1,
        visibility: hidden ? "hidden" : "visible",
      }}
      aria-hidden={hidden}
    >
      {/* Floating dark navy capsule — the blue box from the sketch. The
          whole bar is one rounded pill detached from the screen edges;
          the active tab gets a lighter inset chip inside it. */}
      <ul
        className="pointer-events-auto mx-auto max-w-md grid grid-cols-4 gap-1 p-2 rounded-[26px]"
        style={{
          // Pushed to true near-black per user "add some colour black
          // to make it more not kid". Was #1b2240 → #0d1124 (deep
          // indigo). Now #161826 → #060810 (matte tech-black with a
          // hair of warmth). Same shape, more grown-up surface.
          background: "linear-gradient(135deg, #161826 0%, #060810 100%)",
          // Duolingo-tier double shadow: a soft far halo for elevation
          // off the page, plus a tight 1px white-glaze rim on top for
          // the "lit from above" tile feel. Replaces the previous
          // shadow:none which made the bar look pasted on.
          boxShadow:
            "0 12px 28px -10px rgba(13, 17, 36, 0.55), 0 2px 6px -2px rgba(13, 17, 36, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
          border: "1px solid rgba(10, 14, 26, 0.6)",
        }}
      >
        {TABS.map((t) => {
          const active = isActive(pathname, t);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                onPointerDown={() => {
                  // Subtle haptic on tab switch — Android only (iOS
                  // ignores) but the visual press is everywhere.
                  if (typeof navigator !== "undefined" && navigator.vibrate) {
                    try { navigator.vibrate(6); } catch {}
                  }
                }}
                // After dropping the stacked hanzi+English, the bar
                // collapsed to py-2 + one tiny line of text → user said
                // "why is this so thin now make it like before". Pad
                // back up to the previous total height (~52px tap target)
                // and bump the label size so it carries the bar by
                // itself. Now: py-3.5 + 13px text.
                className="press flex items-center justify-center py-3.5 rounded-[20px] transition-colors"
                style={{
                  background: active ? "rgba(255,255,255,0.12)" : "transparent",
                  color: active ? "#fff" : "rgba(255,255,255,0.55)",
                }}
              >
                <span className="text-[13px] font-extrabold tracking-tight">
                  {t.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
