"use client";

/**
 * Confirm-before-leave guard for immersive flows.
 *
 * Usage:
 *   - Top-bar links (HomeLogo / StreakChip / AccountChip / Cmd+K
 *     result) call `requestNavigation(href)` instead of doing a
 *     plain router.push(). It checks if the current path is an
 *     immersive flow; if yes, fires `ink:leave-guard` with the
 *     intended href and the global LeaveGuardOverlay shows a
 *     confirm sheet. If not, it navigates immediately.
 *   - The overlay lives in app/layout.tsx so the listener is always
 *     mounted regardless of which page is active.
 *
 * Search ICON taps are explicitly NOT guarded (search overlay opens
 * in-page, no navigation yet). But picking a Cmd+K RESULT IS guarded
 * because that actually leaves the page.
 */

import { isImmersiveRoute } from "@/lib/immersive";

const EVT = "ink:leave-guard";

type LeaveGuardDetail = {
  href: string;
  /** Optional copy override for the confirm sheet. */
  message?: string;
};

/** Fire the guard if we're in an immersive flow; navigate otherwise.
 *  The actual navigation happens in the overlay (after confirm) so
 *  this returns void — callers should NOT also call router.push.
 */
export function requestNavigation(href: string, message?: string): void {
  if (typeof window === "undefined") return;
  const pathname = window.location.pathname;
  if (!isImmersiveRoute(pathname)) {
    // Not in an immersive flow — go directly. Using location.assign
    // not router.push because this helper is framework-agnostic and
    // gets called from contexts (event handlers in shared chips)
    // where threading a router instance is awkward.
    window.location.href = href;
    return;
  }
  try {
    window.dispatchEvent(
      new CustomEvent<LeaveGuardDetail>(EVT, { detail: { href, message } }),
    );
  } catch {}
}

export const LEAVE_GUARD_EVT = EVT;
export type { LeaveGuardDetail };
