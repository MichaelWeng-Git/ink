"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import HanziFontSwitcher from "@/components/HanziFontSwitcher";
import type { User } from "@supabase/supabase-js";

// Note: sync lifecycle + Google-name adoption used to live here but
// AuthMenu is desktop-only (`hidden md:flex`), so mobile users' progress
// never synced. That logic moved to <SyncBoot /> in app/layout.tsx,
// which mounts on every viewport. AuthMenu is now identity-display only.

export default function AuthMenu() {
  const [user, setUser] = useState<User | null>(null);
  // CRITICAL: separate "we haven't asked yet" from "we asked and got
  // null". Without this, AuthMenu paints the sign-in button instantly
  // on every mount (e.g. after the post-login redirect lands on /today
  // and TopRightControls remounts). User clicks the avatar before
  // getUser() resolves → routes to /login → signs in → lands back on
  // /today → AuthMenu remounts → instantly paints "Sign in" again → loop.
  // ("我点进账号，它就让我登录，然后登录完还自动给我传送到主页面，
  //  主页面我再点右上角，它又让我登录…")
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [errorMsg, setErrorMsg] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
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

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoaded(true);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  // Close on outside click
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const supabaseConfigured = isSupabaseConfigured();

  const sendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    setStatus("sending");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo:
          typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    if (error) {
      setStatus("error");
      setErrorMsg(error.message);
      return;
    }
    setStatus("sent");
  };

  const signOut = async () => {
    setOpen(false);
    // Shared helper — wipes ink.* / sb-* localStorage before sign-out
    // so device is clean for the next user. See lib/sign-out.ts.
    const { signOutAndClear } = await import("@/lib/sign-out");
    await signOutAndClear("/login");
  };

  // Neutral placeholder while we're asking Supabase whether there's a
  // session. Same w-9 h-9 footprint as the real chip so layout doesn't
  // jump. Critically — NOT a Link to /login. If we rendered the sign-
  // in link here and the user happened to click, they'd ricochet to
  // /login even though they're already signed in (the exact loop the
  // user just reported).
  if (!loaded) {
    return (
      <div
        aria-hidden
        className="w-9 h-9 rounded-full bg-muted ring-1 ring-border"
      />
    );
  }

  // Signed-out: skip the dropdown entirely — link straight to /login
  // so the sign-in experience is a full page, not a cramped popover.
  if (supabaseConfigured && !user) {
    return (
      <Link
        href="/login"
        aria-label="Sign in"
        title="Sign in"
        className="grid place-items-center w-9 h-9 rounded-full bg-muted hover:bg-foreground/10 transition-colors text-foreground"
      >
        <svg
          width="18"
          height="18"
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
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="grid place-items-center w-9 h-9 rounded-full bg-muted hover:bg-foreground/10 transition-colors text-foreground font-bold text-[13px] overflow-hidden ring-1 ring-border"
        aria-label={user ? "Account" : "Sign in"}
        title={user?.email ?? "Sign in"}
      >
        {user ? (
          (() => {
            // Prefer real provider avatar; fall back to email initial
            const meta = user.user_metadata as
              | { avatar_url?: string; picture?: string; full_name?: string; name?: string }
              | undefined;
            const avatar = meta?.avatar_url || meta?.picture;
            if (avatar) {
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatar}
                  alt={meta?.full_name || meta?.name || user.email || "Profile"}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              );
            }
            return (user.email ?? "?").slice(0, 1).toUpperCase();
          })()
        ) : (
          <svg
            width="18"
            height="18"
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
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-border bg-surface shadow-lg p-4 fade-in z-50"
        >
          {!supabaseConfigured ? (
            <div className="text-xs text-muted-foreground leading-relaxed">
              Sign-in is not configured on this build. Your progress lives on
              this device.
            </div>
          ) : user ? (
            <>
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
                Signed in
              </div>
              <div className="text-sm font-medium truncate mb-1">{user.email}</div>
              <div className="text-xs text-muted-foreground mb-4">
                Progress syncs across devices.
              </div>
              <button
                onClick={signOut}
                className="w-full px-4 py-2 rounded-full border border-border text-sm font-semibold hover:bg-muted transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <form onSubmit={sendMagicLink}>
              <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
                Sign in
              </div>
              <div className="text-xs text-muted-foreground mb-3 leading-relaxed">
                Enter your email — we&apos;ll send a one-tap link. Your progress
                will follow you across devices.
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-3 py-2 rounded-full border border-border bg-surface text-sm mb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar/40"
              />
              {status === "sent" ? (
                <div className="text-sm text-jade-deep bg-jade-soft rounded-xl px-3 py-2">
                  Check your email for the link.
                </div>
              ) : status === "error" ? (
                <div className="text-sm text-cinnabar bg-cinnabar-soft rounded-xl px-3 py-2 mb-2">
                  {errorMsg || "Something went wrong."}
                </div>
              ) : null}
              {status !== "sent" && (
                <button
                  type="submit"
                  disabled={status === "sending" || !email.trim()}
                  className="glass-pill-filled w-full h-10 rounded-full text-white text-sm font-bold disabled:opacity-50"
                >
                  {status === "sending" ? "Sending…" : "Send magic link"}
                </button>
              )}
            </form>
          )}

          <div className="mt-4 pt-4 border-t border-border">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
              Preferences
            </div>
            <div className="flex items-center justify-between text-sm py-1.5">
              <span className="text-foreground/80">Appearance</span>
              <ThemeSwitcher />
            </div>
            <div className="flex items-center justify-between text-sm py-1.5">
              <span className="text-foreground/80">Hanzi font</span>
              <HanziFontSwitcher />
            </div>
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="block text-xs text-muted-foreground hover:text-foreground mt-3 underline underline-offset-2"
            >
              All settings →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
