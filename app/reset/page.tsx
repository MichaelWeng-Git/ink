"use client";

import { useEffect, useState } from "react";
import BackButton from "@/components/ui/BackButton";

/**
 * /reset — dev-only "wipe and try as new user" affordance.
 *
 * Hit this URL on any device and it nukes everything localStorage knows
 * about you (progress, placement, onboarding state, duel rank, sync
 * cache) and signs you out of Supabase. Refresh → you're a brand-new
 * user, the onboarding wizard pops, you can walk the first-install
 * flow end-to-end without opening an incognito window.
 *
 * Why this exists (not in /settings): /settings's "Delete account" is a
 * destructive *production* action with a confirmation dance. This is a
 * one-tap dev shortcut for "I want to see what a new user sees" — a
 * completely different intent. Lives at /reset so it stays out of nav.
 *
 * In production we'd lock this behind an env flag or remove it; for
 * now it's the single most useful test affordance in the app.
 */
export default function ResetPage() {
  const [phase, setPhase] = useState<"idle" | "wiping" | "done">("idle");
  const [counts, setCounts] = useState<{ keys: number; bytes: number } | null>(null);

  // Show what's about to be wiped so the user knows it isn't a no-op.
  useEffect(() => {
    if (typeof window === "undefined") return;
    let keys = 0, bytes = 0;
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      keys++;
      bytes += (window.localStorage.getItem(k) ?? "").length;
    }
    setCounts({ keys, bytes });
  }, []);

  const wipe = async () => {
    setPhase("wiping");
    try {
      // 1. Clear all localStorage — kills progress, placement, onboarding,
      //    duel rank, mistakes, work state, achievements, theme prefs.
      window.localStorage.clear();
      // 2. Clear sessionStorage too (rarely used here, but be thorough).
      window.sessionStorage.clear();
      // 3. Sign out of Supabase if a session is restored from cookies.
      try {
        const mod = await import("@/lib/supabase");
        const sb = mod.getSupabase();
        await sb?.auth.signOut();
      } catch {}
      // 4. Best-effort cookie sweep — only same-domain, JS-readable.
      for (const c of document.cookie.split(";")) {
        const name = c.split("=")[0].trim();
        if (!name) continue;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      }
      setPhase("done");
    } catch {
      setPhase("done"); // best effort — proceed even if some step throws
    }
  };

  return (
    <div className="mx-auto max-w-md px-5 pt-20 pb-12 text-center">
      <div className="mb-4 text-left">
        <BackButton fallbackHref="/login" label="Back" variant="pill" />
      </div>
      <div className="font-hanzi text-7xl mb-4 text-cinnabar-deep" style={{ fontWeight: 700 }}>
        始
      </div>
      <div className="text-[10px] uppercase tracking-[0.32em] text-muted-foreground font-extrabold mb-2">
        Dev tool
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight mb-3">
        Wipe and start over
      </h1>
      <p className="text-sm text-muted-foreground leading-relaxed mb-6">
        Clears every trace of you on this device — progress, level, onboarding,
        sign-in — so you land back at the welcome wizard as a brand-new user.
      </p>

      {counts && (
        <div className="text-[11px] text-muted-foreground font-mono mb-6">
          About to wipe: <span className="text-foreground font-bold tabular-nums">{counts.keys}</span> keys
          {" · "}
          <span className="text-foreground font-bold tabular-nums">{(counts.bytes / 1024).toFixed(1)}</span> KB
        </div>
      )}

      {phase === "idle" && (
        <button
          type="button"
          onClick={wipe}
          className="press w-full h-14 rounded-2xl text-white text-base font-extrabold tracking-tight"
          style={{
            background: "var(--cinnabar)",
            boxShadow: "0 6px 12px -4px var(--cinnabar-deep)",
          }}
        >
          Wipe everything →
        </button>
      )}

      {phase === "wiping" && (
        <div className="text-sm text-muted-foreground italic py-4">
          Wiping…
        </div>
      )}

      {phase === "done" && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-jade-soft/60 text-jade-deep font-bold py-3 px-4">
            ✓ Wiped clean.
          </div>
          <a
            href="/"
            className="press block w-full h-14 leading-[56px] rounded-2xl text-white text-base font-extrabold tracking-tight"
            style={{
              background: "var(--jade)",
              boxShadow: "0 6px 12px -4px var(--jade-deep)",
            }}
          >
            Open as a new user →
          </a>
          <p className="text-[11px] text-muted-foreground italic">
            The onboarding wizard will pop up on the next page.
          </p>
        </div>
      )}
    </div>
  );
}
