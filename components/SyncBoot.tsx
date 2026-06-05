"use client";

import { useEffect } from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { startSync, pullAndMerge } from "@/lib/sync";
import { getOnboarding, saveOnboarding } from "@/lib/onboarding";
import { setSyncStatus } from "@/lib/sync-status";

/**
 * Headless component that owns the lifecycle of the cloud-sync layer.
 *
 * Previously this lived inside `AuthMenu`, which only mounts on desktop
 * (the desktop-only top bar is `hidden md:flex`). The practical
 * consequence: **on mobile, sync never started** — users would sign in
 * on their phone, study for 20 minutes, and none of it ever reached the
 * cloud. That's the #1 reason the login flow didn't feel like a "real
 * account system."
 *
 * Mounting this in the root layout fixes it: sync starts once, runs for
 * the page lifetime, and tears down cleanly on unmount.
 *
 * Renders nothing. All it does is:
 *   - subscribe to auth state changes
 *   - start / stop the sync push-listener
 *   - run an initial pull on sign-in
 *   - port a Google display name into onboarding (first sign-in only)
 */
export default function SyncBoot() {
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    if (!supabase) return;

    let stopSync: (() => void) | null = null;

    // Boot path: if a session is already restored from cookies, start
    // sync immediately. The onAuthStateChange handler covers fresh
    // sign-ins.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        stopSync ??= startSync();
        pullAndMerge().catch(() => {});
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        stopSync ??= startSync();
        pullAndMerge().catch(() => {});

        // Adopt the user's Google display name into onboarding on first
        // sign-in so their real name appears in leaderboards / greetings.
        // Don't clobber a name they've explicitly chosen.
        if (event === "SIGNED_IN") {
          const meta = session.user.user_metadata as
            | { full_name?: string; name?: string }
            | undefined;
          const googleName = meta?.full_name || meta?.name;
          if (googleName) {
            const ob = getOnboarding();
            const current = ob?.displayName?.trim() ?? "";
            const isGeneric = !current || /^(user|learner|guest)$/i.test(current);
            if (isGeneric) {
              saveOnboarding({
                goal: ob?.goal ?? "other",
                minutesPerDay: ob?.minutesPerDay ?? 10,
                startingLevel: ob?.startingLevel,
                displayName: googleName,
                completedAt: ob?.completedAt ?? Date.now(),
              });
            }
          }
        }
      } else {
        // Signed out — stop sync and clear any visible status.
        if (stopSync) {
          stopSync();
          stopSync = null;
        }
        setSyncStatus({ kind: "idle" });
      }
    });

    return () => {
      sub.subscription.unsubscribe();
      if (stopSync) stopSync();
    };
  }, []);

  return null;
}
