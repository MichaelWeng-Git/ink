"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { getOnboarding } from "@/lib/onboarding";
import { isImmersiveRoute } from "@/lib/immersive";
import { requestNavigation } from "@/lib/leave-guard";

/**
 * Inline identity surface — shown in the mobile header AND can be
 * inlined anywhere a "who am I right now" affordance is missing. Two
 * states only:
 *
 *   signed in  → avatar + first name (links to /profile)
 *   signed out → "Sign in" pill (links to /login?next=current path)
 *
 * Designed to be small enough to coexist with other chrome (logo,
 * search, hamburger) without crowding. If you want the full account
 * dropdown (theme switcher, sign out, etc.), that's still in AuthMenu —
 * this is the compact identity-only version.
 */
export default function AccountChip({ showName = true }: { showName?: boolean }) {
  const pathname = usePathname() ?? "";
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  // See AccountCard / AuthMenu — distinguish "haven't asked yet" from
  // "asked, got null". Without this, the "Sign in" pill flashes on
  // every mount before Supabase resolves the session.
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!isSupabaseConfigured()) {
      setLoaded(true);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setLoaded(true);
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setLoaded(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      setLoaded(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // SSR placeholder — keeps layout stable across hydration. Also
  // covers the post-mount window before Supabase has answered, so
  // we never flash the "Sign in" pill at a signed-in user.
  if (!mounted || !loaded) {
    return <div className="w-9 h-9 rounded-full bg-muted" aria-hidden />;
  }

  if (!user) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(pathname || "/today")}`}
        className="press inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11px] font-extrabold tracking-tight bg-foreground text-background shrink-0"
        aria-label="Sign in"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <polyline points="10 17 15 12 10 7" />
          <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
        Sign in
      </Link>
    );
  }

  const meta = user.user_metadata as
    | { avatar_url?: string; picture?: string; full_name?: string; name?: string }
    | undefined;
  const avatar = meta?.avatar_url || meta?.picture;
  const name =
    meta?.full_name ||
    meta?.name ||
    getOnboarding()?.displayName ||
    user.email?.split("@")[0] ||
    null;

  // Confirm before leaving a game/lesson — user: "如果用户点击了上面
  // 的 Profile 选项，你是需要一个'确认退出'按钮的".
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isImmersiveRoute(pathname)) return;
    e.preventDefault();
    requestNavigation("/profile");
  };

  return (
    <Link
      href="/profile"
      onClick={onClick}
      aria-label="Profile"
      className="press inline-flex items-center gap-2 pr-2.5 pl-1 h-9 rounded-full hover:bg-muted/50 transition-colors shrink-0"
    >
      <span className="grid place-items-center w-7 h-7 rounded-full bg-muted text-foreground font-bold text-[11px] overflow-hidden ring-1 ring-border shrink-0">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt={name ?? "Profile"}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
            // Hide until the image actually loads, then fade in. Kills
            // the "broken-image flash → real image pop" we used to see
            // when Google's CDN was slow.
            style={{ opacity: 0, transition: "opacity 200ms ease-out" }}
            onLoad={(e) => {
              (e.currentTarget as HTMLImageElement).style.opacity = "1";
            }}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.opacity = "0";
            }}
          />
        ) : name ? (
          name.slice(0, 1).toUpperCase()
        ) : (
          "·"
        )}
      </span>
      {showName && name && (
        <span className="text-[12px] font-extrabold tracking-tight truncate max-w-[88px]">
          {name}
        </span>
      )}
    </Link>
  );
}
