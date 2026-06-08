"use client";

import { usePathname } from "next/navigation";
import HomeLogo from "@/components/HomeLogo";
import CommandTrigger from "@/components/CommandTrigger";
import AccountChip from "@/components/AccountChip";
import StreakChip from "@/components/StreakChip";
// SyncChip removed — sync status is implicit, no chip needed.

/**
 * Decides whether to show the in-app chrome (sidebar, top bar, bottom tab,
 * mobile header). Marketing / focused-flow pages opt out entirely — the
 * landing page (/) needs to look like a brochure, not the app screen with
 * different content inside.
 *
 * Wrap layout's `children` in <AppShell><Content/></AppShell>. The shell
 * decides:
 *   - mobile header visibility
 *   - main element's left margin (for desktop sidebar) and top padding
 *
 * The desktop sidebar / top bar / bottom tab are still standalone components
 * mounted in layout.tsx — they each have their own "hide on these routes"
 * check. This shell just handles the bits that need pathname-aware wrapping.
 */
const MARKETING_PATHS = new Set(["/", "/login", "/privacy", "/terms"]);

// Routes that take the entire screen for an immersive flow. We strip
// the mobile header (account chip + sync strip + hamburger) on these so
// the lesson player isn't fighting 84px of redundant chrome — the
// player has its own progress bar + Back ✕ at the top, and a stray
// "Sign in" pill above THAT was both visually noisy AND ate the room
// that made the user scroll to reach the answers.
//
// Note `/grade/<n>` is a *list* page (browse lessons) — chrome stays.
// Only `/grade/<n>/<lesson-id>` is the immersive lesson player.
function isFullscreenRoute(pathname: string): boolean {
  if (pathname.startsWith("/lesson/")) return true;
  if (pathname.startsWith("/duel/") && pathname !== "/duel" && pathname !== "/duel/") return true;
  if (pathname.startsWith("/room/")) return true;
  // /grade/<n>/<lesson-id> → at least 4 segments after split. /grade/<n> is 3.
  if (pathname.startsWith("/grade/") && pathname.split("/").filter(Boolean).length >= 3) return true;
  // Mini-games own the whole screen — each one provides its own Back/✕.
  // Without this, the BottomTabBar + pb-20 leak past the game's edge and
  // the dark Meme-feed background shows a stripe under the action area
  // ("背景颜色都渗透到旁边的功能条里了"). User feedback.
  if (
    pathname === "/game/chinese-memes" ||
    pathname === "/game/word-dragon" ||
    pathname === "/game/idiom-fill" ||
    pathname === "/game/tone-sleuth" ||
    pathname === "/game/brain-teaser"
  ) return true;
  // Ink Rumble — fullscreen game stage like Ratio Rumble. The page
  // owns its own Back affordance inside the dark frame; the global
  // mobile header (Ink logo + streak + search + avatar) was just
  // chrome noise above the battle. User: "the word rumble page look
  // very unclean and bad" + "make it look like the real ratio rumble".
  if (pathname.startsWith("/ink-rumble")) return true;
  return false;
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const isMarketing = MARKETING_PATHS.has(pathname);
  const isFullscreen = isFullscreenRoute(pathname);
  // User: "就是不管在任何地方，上面那个功能条还是都要有的". Mobile
  // header (Ink logo + streak + search + avatar) now shows on every
  // signed-in page — including the previously "fullscreen" game
  // flows. Only marketing pages (/, /login, /privacy, /terms) still
  // hide it because those are pre-auth and look like a marketing
  // site, not the app. Games still get `data-game-page` so the
  // gesture lockdown CSS keeps working underneath.
  const hideMobileHeader = isMarketing;

  return (
    <>
      {!hideMobileHeader && (
        <header
          className="md:hidden sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70"
          // Pad the top with the device's safe-area inset so the
          // Dynamic Island / notch never covers our chrome. Without
          // this, viewport-fit:cover (set in app/layout.tsx) draws our
          // content edge-to-edge and the avatar + search icon land
          // under the Dynamic Island on iPhone 14 Pro+. The fallback
          // value (8px) makes non-notch devices still get a tiny
          // breathing margin.
          style={{ paddingTop: "max(env(safe-area-inset-top), 8px)" }}
        >
          {/* Row 1: brand at left, search + avatar at right. The
              hamburger MobileNav has been removed per user request —
              "三条杠直接取消，把内容合并到 Profile 里". The same
              secondary destinations (Read, Write, Diary, Shop, etc)
              now live as a "More" section on /profile, reachable by
              tapping the avatar. Cleaner top bar, single tap path to
              everything. */}
          <div className="px-3 h-14 flex items-center justify-between gap-2">
            <HomeLogo />
            <div className="flex items-center gap-1.5 min-w-0">
              <StreakChip />
              <CommandTrigger variant="icon" />
              <AccountChip />
            </div>
          </div>
          {/* SyncChip removed per user "右上角那个 synchronized 是什么
              意思？把那个砍掉". Cloud-sync status is implicit — users
              don't need to see "Synced · 12s ago" in good times. */}
        </header>
      )}

      <main
        // `data-game-page` flips on for every fullscreen flow (Word
        // Dragon, Ink Rumble, Idiom Fill, Brain Teaser, etc.). Tied
        // to the CSS in globals.css that kills pull-to-refresh,
        // long-press menus, and drag-select while inside a game.
        data-game-page={isFullscreen ? "true" : undefined}
        // Lightweight page-transition fade — keyed off pathname so
        // <main>'s children remount on every route change and the
        // `route-fade` class restarts. ~140ms opacity ease keeps the
        // app from feeling "咔嚓" hard-cut between tabs without
        // adding the 240ms page slide the user vetoed in task #41.
        key={pathname}
        className={
          (isMarketing
            ? "min-h-screen"
            : isFullscreen
              ? // Fullscreen flows: no top chrome, no bottom-nav padding —
                // the flow owns the entire viewport (and provides its own
                // Back ✕ + progress).
                "md:ml-56 min-h-screen overflow-x-hidden"
              : "md:ml-56 md:pt-14 pb-20 md:pb-10 min-h-screen overflow-x-hidden") +
          // Skip the fade on marketing routes so the landing page
          // doesn't blink in for inbound social-share visitors.
          (isMarketing ? "" : " route-fade")
        }
      >
        {/* No PageTransition wrapper — it remounted the whole page
            subtree on every navigation (key=pathname) plus a 240ms
            animation, which made going between pages feel slow on
            phones. Each page keeps its own lightweight `fade-up`. */}
        {children}
      </main>
    </>
  );
}
