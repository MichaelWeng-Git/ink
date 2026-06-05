"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { readDuel, tierLabel } from "@/lib/duel-tier";
import { getOnboarding } from "@/lib/onboarding";
import { tierFor } from "@/lib/tier";

/**
 * The hero card on /profile. Shows who you are, where you stand, and gives
 * a single tap into account management. Replaces the generic "Collection"
 * marketing hero — this is the part of /profile that has to feel like
 * "your account", not a screenshot from a landing page.
 *
 * Signed-out users see a ghost variant prompting sign-in.
 */
export default function AccountCard() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [tierName, setTierName] = useState<string>("青铜 III");
  const [tierColor, setTierColor] = useState<string>("#b88455");
  const [tierSeal, setTierSeal] = useState<string>("铜");

  // Auth state
  useEffect(() => {
    setMounted(true);
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Tier — live
  useEffect(() => {
    if (!mounted) return;
    const refresh = () => {
      const duel = readDuel();
      const t = tierFor(duel.rank.tierIdx);
      setTierName(tierLabel(duel.rank));
      setTierColor(t.color);
      setTierSeal(t.hanzi);
    };
    refresh();
    window.addEventListener("ink:duel", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:duel", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [mounted]);

  const meta = user?.user_metadata as
    | { avatar_url?: string; picture?: string; full_name?: string; name?: string }
    | undefined;
  const avatar = meta?.avatar_url || meta?.picture;
  const onboarding = mounted ? getOnboarding() : null;
  const displayName =
    meta?.full_name ||
    meta?.name ||
    onboarding?.displayName ||
    user?.email?.split("@")[0] ||
    null;

  const signOut = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.auth.signOut();
    router.refresh();
  };

  // ─── Signed-out variant ────────────────────────────────────────
  if (mounted && isSupabaseConfigured() && !user) {
    return (
      <div className="card-float rounded-3xl bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-4 mb-4">
          <div
            aria-hidden
            className="grid place-items-center w-14 h-14 rounded-full bg-muted text-muted-foreground"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-base font-extrabold tracking-tight">
              Sign in to sync
            </div>
            <div className="text-xs text-muted-foreground leading-snug mt-0.5">
              Your progress lives on this device. Sign in and it follows you
              across phones, laptops, and tabs.
            </div>
          </div>
        </div>
        <Link
          href="/login?next=/profile"
          className="block text-center h-11 leading-[44px] rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 active:scale-[0.98] transition-all"
        >
          Sign in →
        </Link>
      </div>
    );
  }

  // ─── Signed-in (or pre-mount placeholder) ──────────────────────
  return (
    <div className="card-float rounded-3xl bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-4 mb-4">
        {/* Avatar — real Google picture if available */}
        <div className="relative shrink-0">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt={displayName ?? "Profile"}
              className="w-16 h-16 rounded-full object-cover ring-2 ring-border"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="grid place-items-center w-16 h-16 rounded-full bg-muted text-foreground font-extrabold text-lg ring-2 ring-border">
              {(displayName ?? "?").slice(0, 1).toUpperCase()}
            </div>
          )}
          {/* Tier seal — small pip on the bottom-right of the avatar */}
          <div
            className="absolute -bottom-1 -right-1 grid place-items-center w-7 h-7 rounded-full font-hanzi text-sm ring-2 ring-surface"
            style={{
              background: tierColor,
              color: "white",
              fontWeight: 700,
              boxShadow: "0 4px 6px -2px color-mix(in oklab, black 25%, transparent)",
            }}
            aria-label={`Current rank ${tierName}`}
          >
            {tierSeal}
          </div>
        </div>

        {/* Name + email + tier */}
        <div className="min-w-0 flex-1 pt-1">
          <div className="text-lg font-extrabold tracking-tight truncate">
            {displayName ?? "You"}
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {user?.email ?? "Local device · not signed in"}
          </div>
          <div
            className="inline-flex items-center gap-1 mt-2 text-[10px] uppercase tracking-[0.22em] font-bold"
            style={{ color: tierColor }}
          >
            <span aria-hidden className="font-hanzi text-[11px]">段位</span>
            {tierName}
          </div>
        </div>
      </div>

      {/* Action row — "Manage" link was removed per user feedback
          ("点击 Manage Profile 再点进去才是 Your Settings — 操作起来
          太复杂了"). Settings now lives one tap away via the inline
          Settings tile in the page's "Settings & History" grid, so a
          duplicate Manage button here was just chrome. Sign out stays
          because it's destructive and shouldn't be hidden inside a
          settings subscreen. */}
      {user && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center justify-center h-9 px-4 rounded-full text-xs font-bold text-muted-foreground hover:text-cinnabar-deep transition-colors"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
