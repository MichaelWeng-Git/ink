"use client";

/**
 * Sign-out helper — supabase.auth.signOut() ALONE is not enough.
 *
 * Without this, every Ink localStorage key (progress, streak, wallet,
 * inventory, Mò Mò thread, Lens history, mistakes queue, etc.) stays
 * on the device after sign-out. The next user that signs in sees the
 * previous user's progress / coins / chats. That's a privacy bug at
 * best and an account-mixing data leak at worst.
 *
 * This helper:
 *   1. Pushes any pending local changes to the cloud one last time
 *      so the signed-out user doesn't lose their final session of
 *      progress.
 *   2. Calls supabase.auth.signOut().
 *   3. Sweeps every Ink-namespaced localStorage key so the device is
 *      a clean slate for the next user.
 *   4. Reloads to /login (with `next` so they land somewhere
 *      reasonable after re-auth if they wanted to come back).
 *
 * Keep all our keys prefixed with `ink.` and the sweep stays correct
 * automatically.
 */

import { getSupabase } from "@/lib/supabase";

const INK_KEY_PREFIX = "ink.";
// Supabase stores auth tokens under sb-*. We clear those too so a
// stale token can't accidentally rehydrate the session.
const SUPABASE_KEY_PREFIX = "sb-";
// Legacy keys from before the "ink." rename — progress, theme,
// reminders, etc. still use the "mandarin." prefix. The big one is
// `mandarin.progress.v1`, which isOnboarded() treats as "this person
// has used the app", so leaving it behind makes the NEXT user on a
// shared device skip the level picker and land on /today with the
// previous user's HSK progress still readable. Sweep these too.
const LEGACY_KEY_PREFIX = "mandarin.";

function isOwnedKey(key: string): boolean {
  return (
    key.startsWith(INK_KEY_PREFIX) ||
    key.startsWith(SUPABASE_KEY_PREFIX) ||
    key.startsWith(LEGACY_KEY_PREFIX)
  );
}

function clearLocalData() {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (isOwnedKey(key)) {
        keysToRemove.push(key);
      }
    }
    for (const k of keysToRemove) {
      try { window.localStorage.removeItem(k); } catch {}
    }
  } catch {}
  // sessionStorage too — login flows sometimes stash redirect targets here.
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const key = window.sessionStorage.key(i);
      if (!key) continue;
      if (isOwnedKey(key)) {
        keysToRemove.push(key);
      }
    }
    for (const k of keysToRemove) {
      try { window.sessionStorage.removeItem(k); } catch {}
    }
  } catch {}
  // Also notify any subscribers (StreakChip, WalletChip, etc.) that
  // their underlying data just got nuked so they re-render to empty.
  try {
    window.dispatchEvent(new Event("ink:wallet"));
    window.dispatchEvent(new Event("ink:streak"));
    window.dispatchEvent(new Event("ink:inventory"));
    window.dispatchEvent(new Event("ink:duel"));
    window.dispatchEvent(new Event("ink:momo-thread"));
  } catch {}
}

/**
 * Sign out + clean device + redirect.
 *
 * Returns nothing — by the time it resolves, the page is already
 * navigating to /login.
 */
export async function signOutAndClear(redirectTo: string = "/login"): Promise<void> {
  // 1. Best-effort final push so the signed-in user's last edits
  //    land in the cloud before we wipe local state. Don't block the
  //    sign-out on this — if push fails, sign-out still happens.
  try {
    const sync = await import("@/lib/sync");
    if (typeof sync.pushNow === "function") {
      await Promise.race([
        sync.pushNow(),
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ]);
    }
  } catch {}

  // 2. Supabase sign-out. If the SDK fails (offline, network), we
  //    still want to clear local data so the device isn't carrying
  //    the previous user's progress around forever.
  try {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.auth.signOut();
    }
  } catch {}

  // 3. Sweep everything we wrote.
  clearLocalData();

  // 4. Hard redirect — full page load so React state resets too.
  //    A soft router.push leaves stale hook state in memory.
  if (typeof window !== "undefined") {
    window.location.assign(redirectTo);
  }
}
