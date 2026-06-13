"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { getOnboarding } from "@/lib/onboarding";
import { useProgress } from "@/lib/progress";

/**
 * Single-line "you are here" bar at the top of /today. Tight, app-like.
 *   [avatar] [greeting · "Day N"] [⚙]
 *
 * Replaces the old big "Evening." greeting + date block, which together
 * took ~120px of vertical space for content the user can't act on. Now
 * the same information fits in 44px and leaves room for the feed.
 */
function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Late night";
  if (h < 12) return "Morning";
  if (h < 18) return "Afternoon";
  return "Evening";
}

export default function TodayTopBar() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setMounted(true);
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) =>
      setUser(session?.user ?? null),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  // Days shown up (cumulative, non-consecutive — "anti-streak")
  const days = useProgress((p) =>
    Object.values(p.activity ?? {}).filter((n) => n > 0).length,
  );

  const meta = user?.user_metadata as
    | { avatar_url?: string; picture?: string; full_name?: string; name?: string }
    | undefined;
  const avatar = meta?.avatar_url || meta?.picture;
  const name =
    meta?.full_name ||
    meta?.name ||
    (mounted ? getOnboarding()?.displayName : null) ||
    user?.email?.split("@")[0] ||
    null;

  const dayCount = mounted ? Math.max(1, days) : 1;

  return (
    <div className="flex items-center gap-3 mb-3">
      {/* Avatar — real Google pic, or initials, or ghost */}
      <Link
        href="/profile"
        aria-label="Profile"
        className="shrink-0 grid place-items-center w-10 h-10 rounded-full bg-muted text-foreground font-bold text-sm overflow-hidden ring-1 ring-border hover:ring-2 hover:ring-foreground/30 transition-all"
      >
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt={name ?? "Profile"}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : name ? (
          name.slice(0, 1).toUpperCase()
        ) : (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        )}
      </Link>

      {/* Greeting + day count. greeting() reads the wall clock, so it
          must only render after mount — the server's hour ≠ the
          client's hour and React logs a hydration text mismatch.
          Pre-mount we render "Hello" which matches on both sides. */}
      <div className="min-w-0 flex-1">
        <div className="text-base font-extrabold tracking-tight truncate leading-tight">
          {mounted ? greeting() : "Hello"}
          {name ? `, ${name}` : ""}.
        </div>
        <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mt-0.5">
          Day {dayCount}
        </div>
      </div>
    </div>
  );
}
