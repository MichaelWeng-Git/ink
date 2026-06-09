"use client";

import { getSupabase } from "@/lib/supabase";

/**
 * "Continue with Google" — single branded button using Supabase's OAuth
 * redirect flow.
 *
 * Earlier versions tried to render Google's own GIS (Google Identity
 * Services) button so the user got the one-tap "Continue as <name>"
 * auto-prompt. Two problems:
 *
 *   • The GIS button can't be styled to match the app's Duolingo-style
 *     3D press CTA. User: "make it so you can actually click in it and
 *     feel like a button". Google's button looked flat next to every
 *     other button in the app.
 *   • GIS is fragile in PWA / iOS Safari — the script doesn't always
 *     load, origins have to be whitelisted in Google Cloud Console,
 *     and the rendered button silently no-ops on misconfig.
 *
 * The OAuth redirect path is reliable everywhere: tap → Supabase
 * handles the redirect to Google → user picks account → Supabase
 * redirects back to /login with the session in place →
 * onAuthStateChange in LoginCard takes over.
 *
 * On a new device a brand-new Google account also gets the
 * `ink.just-signed-up` flag set right before the redirect so the
 * post-auth handler routes to /onboarding/level instead of the
 * "Welcome back" interstitial — same logic the email signup branch
 * already uses.
 */
export default function GoogleSignInButton({
  onError,
}: {
  onError?: (msg: string) => void;
  /** Reserved for parity with the old API — no longer fired since the
   *  OAuth redirect takes the user away from this page on success. */
  onSuccess?: () => void;
}) {
  const onClick = async () => {
    const supabase = getSupabase();
    if (!supabase) {
      onError?.("Supabase not configured.");
      return;
    }

    // Mirror the LoginCard.submit() new-account detection. If the
    // device looks fresh (no onboarding / placement / progress
    // markers), set the just-signed-up flag now so the post-auth
    // handler routes to /onboarding/level. Without this, a brand-new
    // Google user with a fresh device skipped the placement test.
    try {
      const markers = [
        "ink.onboarding.v1",
        "ink.placement.v1",
        "mandarin.progress.v1",
      ];
      const wasFresh = markers.every(
        (k) => !window.localStorage.getItem(k),
      );
      if (wasFresh) {
        window.sessionStorage.setItem("ink.just-signed-up", "1");
      }
    } catch {}

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo:
          typeof window !== "undefined"
            ? window.location.origin + "/login"
            : undefined,
      },
    });
    if (error) {
      console.error("[ink/login] OAuth Google error", error);
      onError?.(error.message);
      // Clear the just-signed-up flag if the redirect itself failed —
      // otherwise the NEXT successful login (which might not be a
      // brand-new signup) would also try to route to onboarding.
      try { window.sessionStorage.removeItem("ink.just-signed-up"); } catch {}
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      // Duolingo-style 3D press feedback: white face, soft border, 4 px
      // hard ledge below for the tactile "I can press this" cue. The
      // `.press` global class adds the dip-into-ledge animation on tap.
      className="press w-full inline-flex items-center justify-center gap-3 h-12 rounded-full bg-white text-foreground text-[15px] font-extrabold tracking-tight"
      style={{
        border: "1.5px solid var(--border)",
        boxShadow: "0 4px 0 var(--border)",
        cursor: "pointer",
      }}
    >
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
        <path
          fill="#FFC107"
          d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-11.3 8 12 12 0 1 1 7.6-21.3l5.7-5.7A20 20 0 1 0 24 44a20 20 0 0 0 19.6-23.5z"
        />
        <path
          fill="#FF3D00"
          d="M6.3 14.7l6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.2 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z"
        />
        <path
          fill="#4CAF50"
          d="M24 44a20 20 0 0 0 13.5-5.2l-6.2-5.3A12 12 0 0 1 24 36a12 12 0 0 1-11.3-8l-6.6 5A20 20 0 0 0 24 44z"
        />
        <path
          fill="#1976D2"
          d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4 5.5l6.2 5.3a19.4 19.4 0 0 0 6.1-15.3c0-1.3-.1-2.7-.4-4z"
        />
      </svg>
      Continue with Google
    </button>
  );
}
