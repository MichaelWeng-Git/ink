"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { pullAndMerge } from "@/lib/sync";
import { isOnboarded } from "@/lib/onboarding";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import MoMark from "@/components/MoMark";

type Mode = "signin" | "signup";
type Status = "idle" | "working" | "needs-verify" | "error";

/**
 * Plain email + password auth via Supabase. No OAuth, no magic links — just a
 * normal sign-in form. If the user doesn't have an account they toggle to
 * "sign up" and the same form creates one.
 *
 * After successful sign-in (session present) we pull progress from the cloud,
 * merge with local, then redirect to ?next= (defaults to /today).
 *
 * If the Supabase project requires email confirmation, sign-up will return a
 * user with no session — we show a "check your inbox" hint in that case.
 */
export default function LoginCard() {
  const router = useRouter();
  const params = useSearchParams();
  const nextHref = params.get("next") || "/today";
  const initialError = params.get("error_description") || params.get("error");

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState(
    initialError ? decodeURIComponent(initialError).replace(/\+/g, " ") : "",
  );
  const [signedInAs, setSignedInAs] = useState<string | null>(null);
  // `redirecting` covers the gap between "Supabase says you're signed
  // in" and "router.replace has actually swapped the page". User
  // feedback: "页面总是会闪来闪去的". Without this, after submit the
  // card flips to a "Welcome back" interstitial for ~500ms while
  // pullAndMerge runs, then unmounts as the route changes — a visible
  // flash. When redirecting is true we paint a solid cream overlay so
  // nothing flickers underneath.
  const [redirecting, setRedirecting] = useState(false);

  // Hard safety: if the redirecting overlay is ever up for more than
  // 8 seconds, force it down. Nothing about the sign-in flow should
  // legitimately need that long; if it does, the user shouldn't be
  // staring at "Signing you in…" — they should at least see the
  // login card and be able to retry.
  useEffect(() => {
    if (!redirecting) return;
    const id = window.setTimeout(() => setRedirecting(false), 8000);
    return () => window.clearTimeout(id);
  }, [redirecting]);

  const configured = isSupabaseConfigured();

  // Watch for auth changes — covers session restored on reload AND
  // post-submit session created.
  useEffect(() => {
    if (!configured) return;
    const supabase = getSupabase();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setSignedInAs(data.user.email);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setSignedInAs(session.user.email ?? "");
        if (event === "SIGNED_IN") {
          // User feedback: "为什么我原本那个'登录成功'的按键直接没了".
          // The full auto-redirect skipped the success acknowledgement —
          // user wanted the "Welcome back" beat with a Continue button
          // back. So: stay in the redirecting overlay JUST while pull
          // resolves, then drop the overlay so the "Welcome back"
          // interstitial paints with a real Continue → button. Brand-
          // new signups still go straight to /onboarding/level (no
          // interstitial needed — they have nothing to "welcome back"
          // to).
          setRedirecting(true);
          // Read the just-signed-up flag set by submit() above. Brand-
          // new accounts ALWAYS go to onboarding regardless of what
          // local storage thinks — previous local state has been wiped.
          let justSignedUp = false;
          try {
            justSignedUp = window.sessionStorage.getItem("ink.just-signed-up") === "1";
            window.sessionStorage.removeItem("ink.just-signed-up");
          } catch {}

          if (justSignedUp) {
            // New account → straight to onboarding, no pull (nothing to
            // pull anyway), no intermediate "Welcome back" screen.
            router.replace(
              `/onboarding/level?next=${encodeURIComponent(nextHref)}`,
            );
            return;
          }

          // Returning user — pull cloud progress, then show the
          // "Welcome back" interstitial with a Continue → button.
          //
          // CRITICAL: pullAndMerge() can HANG silently when Supabase
          // is slow / a serverless cold-starts / the network drops.
          // The await would never resolve and the user gets stuck on
          // "Signing you in…" indefinitely (the bug the user just hit
          // — screenshot stuck on the cream overlay with the 墨 mark).
          //
          // Fix: race the pull against a 4-second hard timeout. If
          // the timeout wins we proceed anyway — the rest of the sync
          // layer will catch up in the background, and the user lands
          // on /today with their local data instead of staring at a
          // forever overlay.
          try {
            const timeout = new Promise<void>((resolve) =>
              window.setTimeout(resolve, 4000),
            );
            await Promise.race([
              pullAndMerge().catch(() => {}),
              timeout,
            ]);
          } catch {
            // Belt-and-braces — even the race shouldn't throw.
          }
          if (!isOnboarded()) {
            // Not onboarded — they need to pick a level, can't just
            // continue. Send straight to onboarding, no interstitial.
            router.replace(
              `/onboarding/level?next=${encodeURIComponent(nextHref)}`,
            );
            return;
          }
          // Onboarded returning user: drop the loading overlay so the
          // "Welcome back · Continue →" interstitial renders. User
          // taps Continue to actually navigate.
          setRedirecting(false);
        }
      } else {
        setSignedInAs(null);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [configured, nextHref, router]);

  if (!configured) {
    return (
      <div className="card-float rounded-3xl bg-surface p-6 sm:p-7">
        <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
          Local-only
        </div>
        <p className="text-sm text-foreground/80 leading-relaxed">
          Sign-in isn&apos;t configured on this build. Your progress lives on
          this device only.
        </p>
      </div>
    );
  }

  // Mid-flight redirect overlay. Solid cream, no card, no fade — just
  // a quiet "Signing you in…" message. Stays up until router.replace
  // swaps the page. User feedback "页面总是会闪来闪去的" came from
  // this gap painting the Welcome-back interstitial briefly before
  // unmounting; this branch eliminates that flash entirely.
  if (redirecting) {
    return (
      <div
        className="fixed inset-0 z-[150] grid place-items-center"
        style={{ background: "#f5efde" }}
        aria-live="polite"
        aria-label="Signing you in"
      >
        <div className="text-center">
          {/* SVG path — same FOUT-proof brand mark as splash/login. */}
          <div className="mx-auto mb-3 inline-block">
            <MoMark size={64} color="#2a2942" />
          </div>
          <div className="text-[11px] uppercase tracking-[0.32em] font-extrabold text-muted-foreground">
            Signing you in…
          </div>
        </div>
      </div>
    );
  }

  if (signedInAs) {
    // Welcome-back card — gets the celebration treatment. User: "把
    // 这个页面做得彩色一点". Also: the old "Not your account? Sign
    // out" link confused returning users — they just signed IN, why
    // is the page suggesting they sign out? Moved to Settings (which
    // already has a Sign-out button). If they're on a shared device
    // they can do it there.
    return (
      <div
        className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 text-center"
        style={{
          background:
            "linear-gradient(165deg, var(--cinnabar-soft) 0%, var(--surface) 55%, var(--breeze-soft) 100%)",
          border: "1px solid color-mix(in srgb, var(--cinnabar) 25%, transparent)",
          boxShadow: "0 18px 40px -22px rgba(192,57,43,0.35), 0 6px 14px -6px rgba(0,0,0,0.06)",
        }}
      >
        {/* Confetti dots — small cinnabar / jade / breeze blobs in the
            corners. Purely decorative, position:absolute so the centered
            text isn't pushed around. */}
        <span aria-hidden style={{ position: "absolute", top: 14, left: 22, width: 10, height: 10, borderRadius: 999, background: "var(--cinnabar)", opacity: 0.55 }} />
        <span aria-hidden style={{ position: "absolute", top: 28, right: 36, width: 6, height: 6, borderRadius: 999, background: "var(--jade)", opacity: 0.7 }} />
        <span aria-hidden style={{ position: "absolute", bottom: 22, left: 40, width: 7, height: 7, borderRadius: 999, background: "var(--breeze-deep)", opacity: 0.55 }} />
        <span aria-hidden style={{ position: "absolute", bottom: 36, right: 24, width: 9, height: 9, borderRadius: 999, background: "var(--cinnabar-deep)", opacity: 0.45 }} />

        {/* 欢 in a honey medallion — the brand "welcome" beat. */}
        <div
          aria-hidden
          className="mx-auto mb-3 grid place-items-center"
          style={{
            width: 72,
            height: 72,
            borderRadius: 999,
            background: "var(--cinnabar)",
            color: "#fff",
            fontFamily: "var(--font-hanzi-sans), 'PingFang SC', sans-serif",
            fontSize: 36,
            fontWeight: 800,
            lineHeight: 1,
            boxShadow: "0 6px 0 var(--cinnabar-deep), 0 14px 22px -8px rgba(192,57,43,0.45)",
          }}
        >
          欢
        </div>
        <div className="text-[11px] uppercase tracking-[0.32em] font-bold text-cinnabar-deep mb-2">
          Welcome back
        </div>
        <div className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-1.5 leading-tight">
          Ready to keep going?
        </div>
        <div className="text-xs text-muted-foreground truncate mb-5">
          {signedInAs}
        </div>
        <button
          type="button"
          onClick={() => router.replace(nextHref)}
          className="press inline-flex items-center justify-center h-12 px-8 rounded-full bg-cinnabar text-white text-[15px] font-extrabold tracking-tight w-full max-w-[280px]"
          style={{
            boxShadow: "0 5px 0 var(--cinnabar-deep)",
          }}
        >
          Continue →
        </button>
      </div>
    );
  }

  if (status === "needs-verify") {
    return (
      <div className="card-float rounded-3xl bg-surface p-6 sm:p-7 text-center">
        <div
          aria-hidden
          className="mx-auto mb-3 grid place-items-center w-14 h-14 rounded-2xl bg-cinnabar text-white font-hanzi text-3xl"
          style={{ boxShadow: "0 6px 12px -4px var(--cinnabar-deep)", fontWeight: 700 }}
        >
          信
        </div>
        <div className="text-[11px] uppercase tracking-[0.22em] text-cinnabar-deep font-bold mb-1">
          Verify
        </div>
        <div className="text-base font-extrabold tracking-tight mb-1.5">
          Confirm your email.
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed mb-4 px-2">
          We sent a verification link to{" "}
          <span className="font-extrabold text-foreground">{email}</span>.
          Click it, then come back here and sign in.
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            setMode("signin");
          }}
          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 font-semibold"
        >
          Back to sign in →
        </button>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const em = email.trim();
    const pw = password;
    // Was: silent `if (!em || !pw) return;` — combined with a disabled
    // button this meant clicking "Sign in" with an empty password
    // did literally nothing visible. User: "when i click sign in after
    // i put my email it's not showing anything". Now fail loud.
    if (!em) {
      setStatus("error");
      setErrorMsg("Enter your email.");
      return;
    }
    if (!pw) {
      setStatus("error");
      setErrorMsg(
        mode === "signup"
          ? "Pick a password (6+ characters)."
          : "Enter your password.",
      );
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setStatus("error");
      setErrorMsg(
        "Supabase client unavailable. Restart the dev server after editing .env.local.",
      );
      return;
    }

    setStatus("working");
    setErrorMsg("");

    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: em,
          password: pw,
        });
        if (error) {
          console.error("[ink/login] signIn error", error);
          setStatus("error");
          setErrorMsg(error.message);
          return;
        }
        // onAuthStateChange handles the redirect
      } else {
        // ── Sign up ───────────────────────────────────────────────
        // CRITICAL: BEFORE creating the account, wipe any inherited
        // local state from a previous test session on this device.
        // Otherwise the new user lands on /today with HSK 1-4 already
        // unlocked (because the localStorage from a previous account
        // still claims they finished placement). User caught this:
        // "登录全新的账号应该先问 ... 不是直接解锁".
        try {
          const wipe = [
            "ink.onboarding.v1",
            "ink.placement.v1",
            "mandarin.progress.v1",
            "ink.duel.v1",
            "ink.work.v1",
          ];
          for (const k of wipe) window.localStorage.removeItem(k);
          // Mark the next SIGNED_IN as a fresh signup → onAuthStateChange
          // below will route to /onboarding/level regardless of what
          // pullAndMerge brings back.
          window.sessionStorage.setItem("ink.just-signed-up", "1");
        } catch {}

        const { data, error } = await supabase.auth.signUp({
          email: em,
          password: pw,
        });
        if (error) {
          console.error("[ink/login] signUp error", error);
          setStatus("error");
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          // onAuthStateChange handles the redirect (sees just-signed-up flag)
        } else if (data.user) {
          setStatus("needs-verify");
        } else {
          setStatus("error");
          setErrorMsg("Unexpected response from server. Try again.");
        }
      }
    } catch (err) {
      console.error("[ink/login] auth threw", err);
      setStatus("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Unexpected error.",
      );
    }
  };

  // SIMPLIFIED FORM — user feedback: "字太多、太杂了". Stripped down:
  // Google button → "or" → email + password → primary button → one tiny
  // sign-up link. Removed: field labels (placeholders do the same job),
  // bilingual "还没账号", border-divider headers, etc.
  return (
    <div className="rounded-3xl bg-surface p-5 sm:p-6">
      <div className="mb-4">
        <GoogleSignInButton
          onError={(msg) => {
            setStatus("error");
            setErrorMsg(msg);
          }}
          onSuccess={() => {
            setStatus("idle");
          }}
        />
      </div>

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-border" />
        <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold">
          or
        </div>
        <div className="flex-1 h-px bg-border" />
      </div>

      {status === "error" && errorMsg && (
        <div className="text-[13px] text-cinnabar-deep bg-cinnabar-soft rounded-xl px-3 py-2.5 leading-snug mb-3">
          {errorMsg}
        </div>
      )}

      <form onSubmit={submit} className="space-y-2.5">
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full h-12 px-4 rounded-2xl border border-border bg-background text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar/40 focus-visible:border-cinnabar/40 transition-colors"
        />
        <input
          type="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "signup" ? "Password (6+ chars)" : "Password"}
          className="w-full h-12 px-4 rounded-2xl border border-border bg-background text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar/40 focus-visible:border-cinnabar/40 transition-colors"
        />
        <button
          type="submit"
          // Only disabled while the request is actually in flight.
          // Used to also disable on empty fields; that hid the visual
          // feedback that something was missing. Now the submit
          // handler surfaces a clear "Enter your email/password"
          // message instead of the button quietly ignoring taps.
          disabled={status === "working"}
          className="btn-duo btn-duo-jade mt-1"
        >
          {status === "working"
            ? mode === "signin" ? "Signing in…" : "Creating…"
            : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      <div className="mt-4 text-center text-[12px] text-muted-foreground">
        {mode === "signin" ? "No account?" : "Have one?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setStatus("idle");
            setErrorMsg("");
          }}
          className="font-extrabold text-foreground hover:text-cinnabar-deep underline underline-offset-2"
        >
          {mode === "signin" ? "Sign up" : "Sign in"}
        </button>
      </div>
    </div>
  );
}

