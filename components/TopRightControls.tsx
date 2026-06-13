"use client";

import { usePathname } from "next/navigation";
import AuthMenu from "@/components/AuthMenu";
import CommandTrigger from "@/components/CommandTrigger";
import RankCrownChip from "@/components/RankCrownChip";
import SyncChip from "@/components/SyncChip";

/**
 * Minimal top bar — icon-only search + avatar. Used to also carry a
 * "Search anything…" pill and a settings gear; both cut. The pill made
 * the app look like a Notion clone; the gear duplicated the avatar
 * menu.
 */
export default function TopRightControls() {
  const pathname = usePathname();

  // Hide on marketing / focused-flow pages (mirror of SideNav's check)
  const isMarketingChrome =
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/privacy" ||
    pathname === "/terms";
  if (isMarketingChrome) return null;

  return (
    <header
      className="hidden md:flex fixed top-0 right-0 left-56 h-14 z-40 items-center justify-end gap-1 px-4 border-b border-border/40 bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/50"
      aria-label="Top bar"
    >
      {/* Icon-only search (⌘K). The old "Search anything…" pill was the
          single biggest source of "this looks like Notion" — gone.
          Settings gear cut too — it duplicated the avatar menu. */}
      <div className="mr-auto" />
      <SyncChip />
      <CommandTrigger variant="icon" />
      {/* RankCrownChip hidden — points to /duel which is paused
          (Strategy 1). Restore when multiplayer rooms ship. */}
      {/* <RankCrownChip /> */}
      <AuthMenu />
    </header>
  );
}
