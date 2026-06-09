"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { pullAndMerge } from "@/lib/sync";

/**
 * Google ID-token sign-in via Google Identity Services (GIS).
 *
 * Unlike the OAuth redirect flow (`signInWithOAuth({ provider: "google" })`)
 * which requires Supabase to have your Google client_secret AND a matching
 * redirect URI configured, this path is simpler:
 *
 *   1. Google's GSI JS gives the browser a signed ID token (a JWT).
 *   2. We hand that token to Supabase via signInWithIdToken().
 *   3. Supabase verifies the JWT against Google's public keys — no secret
 *      exchange, no callback dance.
 *
 * Setup needed:
 *   - In .env.local: NEXT_PUBLIC_GOOGLE_CLIENT_ID="<google-oauth-client-id>"
 *   - In Google Cloud Console → Credentials → OAuth client →
 *       Authorized JavaScript origins: add http://localhost:3000 and prod URL
 *   - In Supabase dashboard → Authentication → Providers → Google:
 *       enable it and paste the SAME Client ID in "Authorized Client IDs"
 *       (Client Secret is not required for this flow).
 */
type Window_GIS = Window & {
  google?: {
    accounts: {
      id: {
        initialize: (cfg: {
          client_id: string;
          callback: (resp: { credential: string }) => void;
          ux_mode?: "popup" | "redirect";
          auto_select?: boolean;
        }) => void;
        renderButton: (
          parent: HTMLElement,
          opts: {
            theme?: "outline" | "filled_blue" | "filled_black";
            size?: "small" | "medium" | "large";
            text?: "signin_with" | "signup_with" | "continue_with" | "signin";
            shape?: "rectangular" | "pill" | "circle" | "square";
            width?: number | string;
            logo_alignment?: "left" | "center";
          },
        ) => void;
      };
    };
  };
};

export default function GoogleSignInButton({
  onError,
  onSuccess,
}: {
  onError?: (msg: string) => void;
  onSuccess?: () => void;
}) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);
  const [ready, setReady] = useState(false);
  // If Google's GSI script fails to load OR doesn't render a button
  // within a few seconds, the user is left staring at empty space. Most
  // common cause in production: the deployed origin (e.g.
  // ink-rosy-theta.vercel.app) isn't whitelisted in the Google OAuth
  // Client's "Authorized JavaScript origins". We surface a fallback
  // path (Supabase OAuth redirect) when this happens.
  const [gisFailed, setGisFailed] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !ready || !buttonRef.current) return;
    if (initializedRef.current) return; // guard against React StrictMode double-init
    const g = (window as Window_GIS).google;
    if (!g) return;
    initializedRef.current = true;

    g.accounts.id.initialize({
      client_id: clientId,
      ux_mode: "popup",
      auto_select: false,
      callback: async (resp) => {
        const supabase = getSupabase();
        if (!supabase) {
          onError?.("Supabase not configured.");
          return;
        }
        try {
          // Snapshot whether the local device looked "fresh" BEFORE we
          // sign in. If it has no onboarding markers, we treat the next
          // SIGNED_IN as a brand-new signup so LoginCard routes the user
          // to the placement test instead of the "Welcome back" screen.
          // Mirrors the email-signup branch in LoginCard.submit().
          // User: "where is the asking what level are you page after the
          // new user sign in" — was: Google path skipped this entirely.
          let wasFresh = false;
          try {
            const markers = [
              "ink.onboarding.v1",
              "ink.placement.v1",
              "mandarin.progress.v1",
            ];
            wasFresh = markers.every(
              (k) => !window.localStorage.getItem(k),
            );
          } catch {}
          const { error } = await supabase.auth.signInWithIdToken({
            provider: "google",
            token: resp.credential,
          });
          if (error) {
            console.error("[ink/login] signInWithIdToken error", error);
            onError?.(error.message);
            return;
          }
          if (wasFresh) {
            // Flag the next SIGNED_IN as a fresh signup. LoginCard's
            // onAuthStateChange reads this and routes to /onboarding/level.
            try {
              window.sessionStorage.setItem("ink.just-signed-up", "1");
            } catch {}
          }
          pullAndMerge().catch(() => {});
          onSuccess?.();
        } catch (err) {
          console.error("[ink/login] signInWithIdToken threw", err);
          onError?.(err instanceof Error ? err.message : "Unexpected error.");
        }
      },
    });

    // Clear any prior render
    buttonRef.current.innerHTML = "";
    // User feedback "Google log in sign on the page looks ugly" — the
    // filled_black variant is a billboard on a cream page. "outline" is
    // Google's canonical clean version: white background, gray border,
    // dark text, full-color G logo. Reads as a form field, not a banner.
    g.accounts.id.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "pill",
      width: 320,
      logo_alignment: "center",
    });

    // Verify the button actually rendered. GSI silently no-ops if the
    // origin isn't whitelisted; the parent <div> stays empty. After a
    // short delay, check for ANY child — if still empty, fall back.
    const t = window.setTimeout(() => {
      if (buttonRef.current && buttonRef.current.children.length === 0) {
        console.warn(
          "[ink/login] Google GSI rendered nothing — likely an unwhitelisted origin in Google Cloud Console.",
        );
        setGisFailed(true);
      }
    }, 1200);
    return () => window.clearTimeout(t);
  }, [clientId, ready, onError, onSuccess]);

  // Also: if the script just never loads (network issue, ad-blocker,
  // etc), mark as failed so the fallback path appears.
  useEffect(() => {
    if (!clientId) return;
    const t = window.setTimeout(() => {
      if (!ready) setGisFailed(true);
    }, 4000);
    return () => window.clearTimeout(t);
  }, [clientId, ready]);

  // Fallback path — uses Supabase's OAuth redirect flow instead of GIS.
  // Works regardless of whether the origin is in Google's allowlist
  // because the redirect goes through *Supabase's* domain. Requires the
  // Supabase project to have Google provider enabled with client_id +
  // client_secret pasted in (which the user already did).
  const fallbackSignIn = async () => {
    const supabase = getSupabase();
    if (!supabase) {
      onError?.("Supabase not configured.");
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: typeof window !== "undefined" ? window.location.origin + "/login" : undefined,
      },
    });
    if (error) {
      console.error("[ink/login] OAuth fallback error", error);
      onError?.(error.message);
    }
  };

  if (!clientId) {
    return (
      <div className="text-[11px] text-muted-foreground bg-muted/40 rounded-xl px-3 py-2.5 leading-relaxed">
        Google sign-in needs <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in
        <code className="mx-1">.env.local</code>. Copy your Google OAuth Client
        ID from Supabase dashboard → Authentication → Providers → Google.
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setReady(true)}
        onReady={() => setReady(true)}
        onError={() => setGisFailed(true)}
      />
      {!gisFailed && (
        <div
          ref={buttonRef}
          className="w-full flex justify-center min-h-[44px]"
        />
      )}
      {gisFailed && (
        // Branded fallback button — Supabase OAuth redirect path,
        // independent of GIS / origin allowlisting.
        <button
          type="button"
          onClick={fallbackSignIn}
          // Outlined style to match the canonical Google button when GIS
          // does render. Was black-on-cream → too loud against the form.
          className="press w-full inline-flex items-center justify-center gap-3 h-12 rounded-full bg-white text-foreground text-sm font-extrabold tracking-tight"
          style={{ border: "1px solid var(--border)" }}
        >
          {/* Google G logo as inline SVG */}
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-11.3 8 12 12 0 1 1 7.6-21.3l5.7-5.7A20 20 0 1 0 24 44a20 20 0 0 0 19.6-23.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.2 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44a20 20 0 0 0 13.5-5.2l-6.2-5.3A12 12 0 0 1 24 36a12 12 0 0 1-11.3-8l-6.6 5A20 20 0 0 0 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4 5.5l6.2 5.3a19.4 19.4 0 0 0 6.1-15.3c0-1.3-.1-2.7-.4-4z" />
          </svg>
          Sign into Ink with Google
        </button>
      )}
    </>
  );
}
