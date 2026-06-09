"use client";

/**
 * Local "streak reminder" notifications.
 *
 * Real Web Push (VAPID + server endpoint + Service Worker push handler)
 * is a bigger lift than fits in one pass, but the in-browser
 * Notification API gets us 80% of the value for ~0% of the backend
 * work — and it's the only thing iOS 16.4+ PWAs respect anyway.
 *
 * What this does:
 *   - Asks the user for Notification permission on first opt-in.
 *   - Runs a one-shot heartbeat that fires a notification IF
 *       (a) the user has the `notifs` pref enabled,
 *       (b) it's after 19:00 local time,
 *       (c) the current streak is > 0,
 *       (d) the user hasn't completed a lesson today,
 *       (e) we haven't already nudged them today.
 *   - Records last-nudged date in localStorage so we don't double-fire.
 *
 * What this DOESN'T do:
 *   - Notify when the tab is closed. (That's true Web Push — TODO.)
 *   - Schedule cross-day reminders. The heartbeat only runs while the
 *     PWA is in the foreground; if you never open Ink that day, you
 *     don't get nudged. Acceptable for v1 — better than today's
 *     "we never nudge anyone ever".
 */

import { getPref } from "@/lib/settings";
import { getStreakState } from "@/lib/streak";

const LAST_NUDGE_KEY = "ink.notif.lastNudge.v1";
const LAST_LESSON_KEY = "ink.notif.lastLesson.v1";

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Returns true if the browser supports the Notification API at all. */
export function isSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export type PermissionState = "default" | "granted" | "denied" | "unsupported";

export function getPermission(): PermissionState {
  if (!isSupported()) return "unsupported";
  try {
    return Notification.permission as PermissionState;
  } catch {
    return "unsupported";
  }
}

/** Ask the user. Resolves to the new permission state. Noop if already
 *  granted / denied. */
export async function requestPermission(): Promise<PermissionState> {
  if (!isSupported()) return "unsupported";
  const cur = Notification.permission;
  if (cur === "granted" || cur === "denied") return cur as PermissionState;
  try {
    const next = await Notification.requestPermission();
    return next as PermissionState;
  } catch {
    return "denied";
  }
}

/** Call this from anywhere a "lesson completed" event happens so the
 *  heartbeat won't nudge a user who already practiced today. */
export function markLessonToday(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_LESSON_KEY, todayStr());
  } catch {}
}

function alreadyNudgedToday(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(LAST_NUDGE_KEY) === todayStr();
  } catch {
    return true;
  }
}

function markNudgedToday(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_NUDGE_KEY, todayStr());
  } catch {}
}

function didLessonToday(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(LAST_LESSON_KEY) === todayStr();
  } catch {
    return false;
  }
}

/** One-shot evaluation. Returns true if a notification was fired. */
export function maybeNudge(): boolean {
  if (!isSupported()) return false;
  if (getPermission() !== "granted") return false;
  if (!getPref("notifs")) return false;
  const now = new Date();
  if (now.getHours() < 19) return false; // before 7pm — too early
  if (alreadyNudgedToday()) return false;
  if (didLessonToday()) return false;
  const streak = getStreakState();
  if (streak.count <= 0) return false;
  if (streak.litToday) return false;
  try {
    const n = new Notification("Keep your streak alive 🔥", {
      body: `You're on a ${streak.count}-day streak. A quick lesson keeps it going.`,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "ink-streak",
    });
    // Tapping the notification focuses the tab and opens /today.
    n.onclick = () => {
      try {
        window.focus();
        window.location.assign("/today");
        n.close();
      } catch {}
    };
    markNudgedToday();
    return true;
  } catch {
    return false;
  }
}

/** Mount this once from a top-level client component (AppShell). It
 *  schedules a check every 15 min and on visibility-change. Cheap. */
export function startStreakHeartbeat(): () => void {
  if (typeof window === "undefined") return () => {};
  let timer: ReturnType<typeof setInterval> | null = null;
  const tick = () => { try { maybeNudge(); } catch {} };
  // Run once on mount + on every visibility-change back to visible.
  tick();
  const onVis = () => { if (document.visibilityState === "visible") tick(); };
  document.addEventListener("visibilitychange", onVis);
  timer = setInterval(tick, 15 * 60 * 1000);
  return () => {
    document.removeEventListener("visibilitychange", onVis);
    if (timer) clearInterval(timer);
  };
}
