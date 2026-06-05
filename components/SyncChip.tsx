"use client";

import { useEffect, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { onSyncStatus, type SyncState, getSyncStatus } from "@/lib/sync-status";
import { pushNow } from "@/lib/sync";

/**
 * Tiny pill that surfaces the cloud-sync state — the missing piece that
 * made the login feel like "nothing happens after I sign in." Now every
 * page of the app shows, at a glance:
 *
 *   • green dot  · "Synced · 12s ago"   — last push succeeded
 *   • amber dot  · "Saving…"            — push in flight
 *   • amber dot  · "Pulling…"           — initial pull on sign-in
 *   • grey dot   · "Offline · queued"   — no network, push deferred
 *   • red  dot   · "Sync failed · Retry" — last attempt errored
 *   • (hidden)                            — signed out (nothing to sync)
 *
 * Auto-refreshes the "Xs ago" label every 10s without re-rendering on
 * every tick from outside.
 */

function fmtAgo(ms: number): string {
  if (ms < 5_000) return "just now";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return "a while ago";
}

export default function SyncChip({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<SyncState>(() => getSyncStatus());
  const [signedIn, setSignedIn] = useState(false);
  // Tick — used to refresh the "Xs ago" label without depending on
  // status changes. Updates every 10s while we have a synced state.
  const [, setTick] = useState(0);

  useEffect(() => onSyncStatus(setStatus), []);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setSignedIn(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (status.kind !== "synced") return;
    const id = window.setInterval(() => setTick((t) => t + 1), 10_000);
    return () => window.clearInterval(id);
  }, [status.kind]);

  // Hide entirely for signed-out users — sync is irrelevant.
  if (!signedIn) return null;
  if (status.kind === "idle") return null;

  let dotColor = "var(--muted-foreground)";
  let label = "";
  let actionable = false;

  switch (status.kind) {
    case "pulling":
      dotColor = "var(--apricot, #d49a3a)";
      label = "Pulling…";
      break;
    case "pushing":
      dotColor = "var(--apricot, #d49a3a)";
      label = "Saving…";
      break;
    case "synced":
      dotColor = "var(--jade, #3a8f6a)";
      label = compact ? "Synced" : `Synced · ${fmtAgo(Date.now() - status.at)}`;
      break;
    case "offline":
      dotColor = "var(--muted-foreground)";
      label = compact ? "Offline" : "Offline · queued";
      break;
    case "error":
      dotColor = "var(--cinnabar, #cc3838)";
      label = compact ? "Failed" : "Sync failed · Retry";
      actionable = true;
      break;
  }

  const content = (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-tight text-foreground/80 bg-surface"
      style={{ border: "1px solid var(--border)" }}
    >
      <span
        aria-hidden
        className={status.kind === "pulling" || status.kind === "pushing" ? "animate-pulse" : ""}
        style={{
          width: 6,
          height: 6,
          borderRadius: 999,
          background: dotColor,
          flexShrink: 0,
        }}
      />
      <span className="truncate max-w-[140px]">{label}</span>
    </span>
  );

  if (actionable) {
    return (
      <button
        type="button"
        onClick={() => { pushNow().catch(() => {}); }}
        className="press"
        aria-label="Retry sync"
      >
        {content}
      </button>
    );
  }
  return content;
}
