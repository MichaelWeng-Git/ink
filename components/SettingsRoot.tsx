"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { read, write } from "@/lib/progress";
import { readDuel } from "@/lib/duel-tier";
import { readPlacement } from "@/lib/placement";
import { getOnboarding, saveOnboarding } from "@/lib/onboarding";
import { readWork } from "@/lib/work-state";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import HanziFontSwitcher from "@/components/HanziFontSwitcher";
import ToggleRow from "@/components/ui/ToggleRow";
import { isTtsMuted, setTtsMuted } from "@/lib/speak";
import {
  getPermission as getNotifPermission,
  requestPermission as requestNotifPermission,
  isSupported as notifsSupported,
} from "@/lib/notifications";
import { getPref, setPref } from "@/lib/settings";

type Minutes = 5 | 10 | 20 | 30;

const MINUTES: { v: Minutes; label: string }[] = [
  { v: 5, label: "5 min" },
  { v: 10, label: "10 min" },
  { v: 20, label: "20 min" },
  { v: 30, label: "30 min" },
];

export default function SettingsRoot() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [minutes, setMinutes] = useState<Minutes>(10);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ttsMuted, setTtsMutedState] = useState(false);
  const [notifState, setNotifState] = useState<"default" | "granted" | "denied" | "unsupported">(
    "default",
  );

  // Auth
  useEffect(() => {
    setMounted(true);
    setMinutes(getOnboarding()?.minutesPerDay ?? 10);
    setTtsMutedState(isTtsMuted());
    setNotifState(notifsSupported() ? getNotifPermission() : "unsupported");
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) =>
      setUser(session?.user ?? null),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  const setDailyMinutes = (v: Minutes) => {
    setMinutes(v);
    const ob = getOnboarding();
    saveOnboarding({
      goal: ob?.goal ?? "other",
      minutesPerDay: v,
      startingLevel: ob?.startingLevel,
      displayName: ob?.displayName ?? "",
      completedAt: ob?.completedAt ?? Date.now(),
    });
  };

  /** Bundles everything in localStorage that's actually yours into a single
   *  JSON download. Mirrors the shape sync.ts pushes to Supabase. */
  const exportData = () => {
    const data = {
      progress: read(),
      duel: readDuel(),
      placement: readPlacement(),
      onboarding: getOnboarding(),
      work: readWork(),
      exportedAt: new Date().toISOString(),
      account: user
        ? { email: user.email, id: user.id }
        : null,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `ink-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      try {
        const parsed = JSON.parse(text);
        const progress = parsed.progress ?? parsed; // backwards-compat
        write(progress);
        setImportMsg("Imported. Reload to see it everywhere.");
        setTimeout(() => setImportMsg(null), 4000);
      } catch {
        setImportMsg("Couldn't read that file.");
        setTimeout(() => setImportMsg(null), 4000);
      }
    });
  };

  const signOut = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.auth.signOut();
    router.push("/login");
  };

  const deleteAccount = async () => {
    setBusy(true);
    try {
      // Best-effort: nuke the cloud row first, then sign out, then clear
      // local state. The /api/account/delete route is what wipes the row
      // (it uses the service-role key — can't be done client-side).
      if (user) {
        await fetch("/api/account/delete", { method: "POST" });
        const supabase = getSupabase();
        await supabase?.auth.signOut();
      }
      // Wipe local state regardless of cloud outcome
      try {
        for (const k of [
          "ink.progress.v1",
          "ink.duel.v1",
          "ink.placement.v1",
          "ink.onboarding.v1",
          "ink.work.v1",
          "mandarin.progress.v1", // legacy
        ]) {
          window.localStorage.removeItem(k);
        }
      } catch {}
      window.location.href = "/today";
    } finally {
      setBusy(false);
    }
  };

  const supaConfigured = isSupabaseConfigured();

  return (
    <div className="space-y-7">
      {/* ─── ACCOUNT ─────────────────────────────────────────────── */}
      <Section title="Account">
        {!supaConfigured ? (
          <Row
            label="Sign-in"
            value="Not configured on this build."
            sub="Progress lives on this device only."
          />
        ) : !user ? (
          <Link
            href="/login?next=/settings"
            className="block w-full text-center h-11 leading-[44px] rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 transition"
          >
            Sign in
          </Link>
        ) : (
          <>
            <Row label="Email" value={user.email ?? "—"} />
            <Row
              label="Display name"
              value={
                (user.user_metadata as { full_name?: string } | undefined)
                  ?.full_name ??
                getOnboarding()?.displayName ??
                user.email?.split("@")[0] ??
                "—"
              }
            />
            {/* Sign out + Delete were here — moved to the bottom
                Danger zone with sibling destructive actions per user
                "把同样级别的按钮排在一起". */}
          </>
        )}
      </Section>

      {/* ─── LEARNING ─────────────────────────────────────────────── */}
      {/* Grouped per user "把同样级别的按钮排在一起" — anything that
          affects how lessons play sits in one section: daily goal,
          auto-play pronunciation, what's visible during answers. */}
      <Section title="Learning">
        <div className="text-xs text-muted-foreground mb-3 leading-relaxed">
          Daily goal
        </div>
        <div className="grid grid-cols-4 gap-2 mb-2">
          {MINUTES.map((m) => (
            <button
              key={m.v}
              type="button"
              onClick={() => setDailyMinutes(m.v)}
              className="h-12 rounded-2xl border-2 text-sm font-extrabold tracking-tight transition-all"
              style={{
                borderColor: minutes === m.v ? "var(--breeze-deep)" : "var(--border)",
                background: minutes === m.v ? "var(--breeze-soft)" : "var(--surface)",
                color: minutes === m.v ? "var(--breeze-deep)" : "var(--foreground)",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="divide-y divide-border/60">
          <ToggleRow
            prefKey="autoplay"
            label="Auto-play pronunciation"
            sub="Speak the answer word the moment it's revealed."
          />
          <ToggleRow
            prefKey="showPinyin"
            label="Show pinyin"
            sub="Display tone-colored pinyin under hanzi."
          />
          <ToggleRow
            prefKey="showEnglish"
            label="Show English"
            sub="Show translation under each example sentence."
          />
        </div>
      </Section>

      {/* ─── NOTIFICATIONS ────────────────────────────────────────── */}
      <Section title="Notifications">
        <div className="divide-y divide-border/60">
          <ToggleRow
            label="Daily reminder"
            sub={
              notifState === "denied"
                ? "Blocked in your browser settings — enable Notifications for Ink there to turn this on."
                : notifState === "unsupported"
                  ? "This browser can't show notifications."
                  : "Streak nudge after 7pm if you haven't practiced yet."
            }
            value={notifState === "granted" && mounted && getPref("notifs")}
            onChange={async (next) => {
              if (notifState === "unsupported" || notifState === "denied") return;
              if (next) {
                // Ask for the OS-level permission first; only flip the
                // pref if the user grants. Otherwise leaving the
                // toggle "on" while permission is "default" creates a
                // lie ("I told it yes, it never nudged me").
                const result = await requestNotifPermission();
                setNotifState(result);
                if (result === "granted") setPref("notifs", true);
              } else {
                setPref("notifs", false);
              }
            }}
          />
        </div>
        {notifState === "default" && (
          <div className="text-[11px] text-muted-foreground mt-2 italic">
            We&apos;ll only ping you once a day, after 7pm, and only if your
            streak is at risk.
          </div>
        )}
      </Section>

      {/* ─── SOUNDS & HAPTICS ─────────────────────────────────────── */}
      <Section title="Sounds & Haptics">
        <div className="divide-y divide-border/60">
          <ToggleRow
            prefKey="sounds"
            label="Sound effects"
            sub="Soft chimes for correct / wrong / streak."
          />
          <ToggleRow
            label="Mute pronunciation"
            sub="Stop speaking new words out loud."
            value={ttsMuted}
            onChange={(next) => {
              setTtsMuted(next);
              setTtsMutedState(next);
            }}
          />
          <ToggleRow
            prefKey="haptics"
            label="Haptic feedback"
            sub="Buzz on tap, success, mistakes. Android only."
          />
          <ToggleRow
            prefKey="ttsHq"
            label="High-quality voice"
            sub="Use OpenAI TTS instead of the device's robotic voice."
          />
        </div>
      </Section>

      {/* ─── DISPLAY ──────────────────────────────────────────────── */}
      <Section title="Display">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">Appearance</span>
            <ThemeSwitcher />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">Hanzi font</span>
            <HanziFontSwitcher />
          </div>
        </div>
      </Section>

      {/* ─── DATA ─────────────────────────────────────────────────── */}
      <Section title="Data">
        <div className="text-xs text-muted-foreground mb-3 leading-relaxed">
          Everything you&apos;ve learned is yours. Export a JSON copy any
          time. Import overwrites your local progress.
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportData}
            className="inline-flex items-center justify-center h-10 px-5 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 transition"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center justify-center h-10 px-5 rounded-full bg-background border-2 border-border text-sm font-bold hover:border-foreground/40 transition"
          >
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={importData}
            className="hidden"
          />
        </div>
        {importMsg && (
          <div className="mt-3 text-xs text-jade-deep bg-jade-soft rounded-xl px-3 py-2">
            {importMsg}
          </div>
        )}
      </Section>

      {/* ─── ABOUT ────────────────────────────────────────────────── */}
      <Section title="About">
        <div className="flex flex-wrap gap-2">
          <Link
            href="/privacy"
            className="inline-flex items-center justify-center h-10 px-4 rounded-full bg-background border border-border text-xs font-bold hover:border-foreground/40 transition"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="inline-flex items-center justify-center h-10 px-4 rounded-full bg-background border border-border text-xs font-bold hover:border-foreground/40 transition"
          >
            Terms
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center justify-center h-10 px-4 rounded-full bg-background border border-border text-xs font-bold hover:border-foreground/40 transition"
          >
            About Ink
          </Link>
        </div>
      </Section>

      {/* ─── DANGER ZONE — all destructive actions grouped ──────── */}
      <Section title="Danger zone">
        <div className="flex flex-wrap gap-2">
          {user && (
            <button
              type="button"
              onClick={signOut}
              className="press inline-flex items-center justify-center h-11 px-5 rounded-full bg-background border-2 border-border text-sm font-bold hover:border-foreground/40 transition"
            >
              Sign out
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowReset(true)}
            className="press inline-flex items-center justify-center h-11 px-5 rounded-full bg-background border-2 border-border text-sm font-bold hover:border-foreground/40 transition"
          >
            Reset progress
          </button>
          {user && (
            <button
              type="button"
              onClick={() => setShowDelete(true)}
              className="press inline-flex items-center justify-center h-11 px-5 rounded-full bg-background border-2 border-cinnabar/40 text-cinnabar-deep text-sm font-bold hover:bg-cinnabar-soft transition"
            >
              Delete account
            </button>
          )}
        </div>
        <div className="text-[11px] text-muted-foreground mt-3">
          Reset wipes lessons + streak on this device but keeps your
          account. Delete erases everything everywhere and can&apos;t be
          undone.
        </div>
      </Section>

      {/* ─── DELETE CONFIRM ───────────────────────────────────────── */}
      {showDelete && (
        <DeleteAccountDialog
          email={user?.email ?? ""}
          busy={busy}
          onCancel={() => setShowDelete(false)}
          onConfirm={deleteAccount}
        />
      )}

      {/* ─── RESET PROGRESS CONFIRM ───────────────────────────────── */}
      {showReset && (
        <ResetProgressDialog
          onCancel={() => setShowReset(false)}
          onConfirm={resetProgress}
        />
      )}
    </div>
  );

  // ─── Reset progress — wipes lessons + streak locally, keeps account.
  // Cloud sync will repopulate the next time the user practices, so
  // this is "start over on this device" not "delete my data forever".
  function resetProgress() {
    try {
      const KEEP = new Set([
        "ink.onboarding.v1",
        "ink.placement.v1",
      ]);
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (!k) continue;
        if (k.startsWith("ink.") && !KEEP.has(k)) toRemove.push(k);
      }
      toRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {}
    window.location.href = "/today";
  }
}

// ─── small subcomponents ────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card-float rounded-3xl bg-surface p-5 sm:p-6">
      <h2 className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-4">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="py-2 border-b border-border/60 last:border-0">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-bold mb-0.5">
        {label}
      </div>
      <div className="text-sm font-semibold break-all">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

function ResetProgressDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] grid place-items-center px-5 fade-in"
      style={{ background: "rgba(20,20,30,0.55)" }}
      onClick={onCancel}
    >
      <div
        className="card-float-lg w-full max-w-md rounded-3xl bg-surface p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden
          className="mx-auto mb-3 grid place-items-center w-12 h-12 rounded-full bg-cinnabar-soft text-cinnabar-deep font-hanzi text-2xl"
          style={{ fontWeight: 700 }}
        >
          重
        </div>
        <h2 className="text-xl font-extrabold tracking-tight text-center mb-1.5">
          Reset your progress?
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed text-center mb-5">
          This clears every lesson, streak day, mistake, and wallet coin on
          this device. Your account, sign-in, and onboarding answers stay.
          If you&apos;re signed in, the cloud copy will restore on your next
          practice — use Delete account if you want it gone everywhere.
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="h-11 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 transition"
          >
            Keep
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-11 rounded-full bg-cinnabar text-white text-sm font-extrabold tracking-tight hover:brightness-110 transition"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteAccountDialog({
  email,
  busy,
  onCancel,
  onConfirm,
}: {
  email: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = useState("");
  const matches = typed.trim().toLowerCase() === "delete";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] grid place-items-center px-5 fade-in"
      style={{ background: "rgba(20,20,30,0.55)" }}
      onClick={onCancel}
    >
      <div
        className="card-float-lg w-full max-w-md rounded-3xl bg-surface p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden
          className="mx-auto mb-3 grid place-items-center w-12 h-12 rounded-full bg-cinnabar-soft text-cinnabar-deep font-hanzi text-2xl"
          style={{ fontWeight: 700 }}
        >
          删
        </div>
        <h2 className="text-xl font-extrabold tracking-tight text-center mb-1.5">
          删除你的账户？
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed text-center mb-4">
          This is permanent. We&apos;ll erase your cloud progress, segment,
          mistake bank, and onboarding answers. Local data on this device
          will also be cleared.
        </p>
        {email && (
          <div className="text-xs text-muted-foreground text-center mb-4 break-all">
            <span className="opacity-75">Account: </span>
            <span className="font-semibold text-foreground">{email}</span>
          </div>
        )}

        <label className="block mb-4">
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
            Type DELETE to confirm
          </div>
          <input
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="DELETE"
            className="w-full h-11 px-4 rounded-2xl border-2 border-border bg-background text-base font-bold focus-visible:outline-none focus-visible:border-cinnabar/40 transition-colors"
            autoFocus
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-11 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 transition disabled:opacity-50"
          >
            Keep
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!matches || busy}
            className="h-11 rounded-full bg-cinnabar text-white text-sm font-extrabold tracking-tight hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
