"use client";

// Sync localStorage state ⇄ Supabase user_progress (signed-in users only).
//
// What gets synced (all packed into a single JSONB column for simplicity):
//   - progress  · vocab words, lessons completed, quizzes, activity, streak
//   - duel      · ranked-match rank, season points, win/loss, history
//   - placement · which HSK levels you've tested out of
//   - onboarding· goal, daily-minutes, display name
//   - work      · 老王 shop scenario progress
//
// Strategy:
//   1. On sign-in: pull remote bundle → merge with local → write back.
//   2. On any state change: debounce + push the full bundle.
//
// Conflict resolution per-section:
//   - progress: per-key "newer ts wins" + activity-count max-merge
//   - duel:     newest match by history[0].ts (whichever side has played more
//               recently is the source of truth — keeps rank in sync)
//   - placement:max of `unlocked` (you only ever go up; never lose a level)
//   - onboarding: prefer side with non-empty displayName, else newest completedAt
//   - work:     newest changedAt
//
// New device sign-in correctly inherits all of: words known, 段位, HSK level
// reached, profile name. Previously only words/lessons/activity carried over.

import { getSupabase } from "@/lib/supabase";
import {
  read as readProgress,
  write as writeProgress,
  type Progress,
  type WordState,
  type LessonState,
  type QuizState,
  type MistakeEntry,
} from "@/lib/progress";
import {
  readDuel,
  writeDuel,
  type DuelState,
  type Rank,
} from "@/lib/duel-tier";
import {
  readPlacement,
  type Placement,
} from "@/lib/placement";
import {
  getOnboarding,
  saveOnboarding,
  type OnboardingState,
} from "@/lib/onboarding";
import {
  readWork,
  type WorkState,
} from "@/lib/work-state";
import {
  getAllLensEntries,
  setAllLensEntries,
  mergeLensHistories,
  type LensEntry,
} from "@/lib/lens-history";
import {
  getStreakRecord,
  setStreakRecord,
  mergeStreakRecords,
} from "@/lib/streak";
import {
  getAllPlays,
  setAllPlays,
} from "@/lib/game-plays";
import {
  getWalletSnapshot,
  setWalletSnapshot,
  mergeWallets,
} from "@/lib/wallet";
import {
  getInventorySnapshot,
  setInventorySnapshot,
  mergeInventories,
} from "@/lib/inventory";
import { setSyncStatus } from "@/lib/sync-status";

// ─── Bundle shape ─────────────────────────────────────────────────────────

type Bundle = {
  progress: Progress;
  duel?: DuelState;
  placement?: Placement;
  onboarding?: OnboardingState;
  work?: WorkState;
  // v3 additions — user reported losing these on re-login. All three
  // were on-device-only; now they ride in the cloud bundle so a new
  // device signing in inherits the full history.
  lens?: LensEntry[];
  // v5: streak now carries the freeze inventory too (count + protected
  // dates). Freezes were device-local before — bought on phone A,
  // missing on phone B. Optional field so v4 remote bundles still parse.
  streak?: { days: string[]; freezes?: { count: number; protected: string[] } };
  gamePlays?: Record<string, number>;
  // v4 additions — Vault economy. Coins survive devices; outfit
  // collection + equipped slot do too. Without these, a user could
  // grind coins on phone A, open packs, then sign in on phone B and
  // see an empty closet — that's exactly the "history disappears"
  // bug we already fixed for lessons & rumble.
  wallet?: number;
  inventory?: { owned: string[]; equipped: string | null };
  /** Schema version — bump if the merge semantics change */
  v?: number;
};

const SCHEMA_VERSION = 5;

const emptyProgress: Progress = {
  words: {},
  lessons: {},
  quizzes: {},
  mistakes: {},
  activity: {},
};

// ─── Merge helpers ────────────────────────────────────────────────────────

function newer<T extends { ts: number }>(
  a: T | undefined,
  b: T | undefined,
): T | undefined {
  if (!a) return b;
  if (!b) return a;
  return a.ts >= b.ts ? a : b;
}

/** Two mistake entries → the truer one. Misses sum (don't lose tries);
 *  recoveries take the lower side (any device that broke recovery wins);
 *  lastMiss keeps the most recent. */
function mergeMistake(
  a: MistakeEntry | undefined,
  b: MistakeEntry | undefined,
): MistakeEntry {
  if (!a) return b!;
  if (!b) return a;
  return {
    misses: Math.max(a.misses, b.misses),
    recoveries: Math.min(a.recoveries, b.recoveries),
    lastMiss: Math.max(a.lastMiss, b.lastMiss),
  };
}

export function mergeProgress(local: Progress, remote: Progress): Progress {
  const out: Progress = {
    words: { ...remote.words },
    lessons: { ...remote.lessons },
    quizzes: { ...remote.quizzes },
    mistakes: { ...(remote.mistakes ?? {}) },
    activity: { ...(remote.activity ?? {}) },
    last: remote.last,
  };
  for (const [k, v] of Object.entries(local.words)) {
    out.words[k] = newer<WordState>(out.words[k], v) ?? v;
  }
  for (const [k, v] of Object.entries(local.lessons)) {
    out.lessons[k] = newer<LessonState>(out.lessons[k], v) ?? v;
  }
  for (const [k, v] of Object.entries(local.quizzes ?? {})) {
    out.quizzes[k] = newer<QuizState>(out.quizzes[k], v) ?? v;
  }
  // Mistakes — merge by "lastSeen" timestamp if present, else accumulate counts
  for (const [k, v] of Object.entries(local.mistakes ?? {})) {
    const remoteMistake = out.mistakes[k];
    out.mistakes[k] = mergeMistake(remoteMistake, v);
  }
  for (const [k, v] of Object.entries(local.activity ?? {})) {
    out.activity[k] = Math.max(out.activity[k] ?? 0, v);
  }
  if (local.last) {
    const localTs =
      local.lessons[`${local.last.grade}/${local.last.lesson}`]?.ts ?? 0;
    const remoteTs = remote.last
      ? remote.lessons[`${remote.last.grade}/${remote.last.lesson}`]?.ts ?? 0
      : 0;
    out.last = localTs >= remoteTs ? local.last : remote.last;
  }
  return out;
}

/** Most recent match wins — keeps 段位 + win-loss in sync across devices. */
function mergeDuel(
  local: DuelState | undefined,
  remote: DuelState | undefined,
): DuelState | undefined {
  if (!local) return remote;
  if (!remote) return local;
  const localTs = local.history[0]?.ts ?? 0;
  const remoteTs = remote.history[0]?.ts ?? 0;
  // If one side has truly never played, prefer the side that has.
  if (localTs === 0 && remoteTs === 0) {
    // Pick whichever has higher best rank — symbolically "you've earned this"
    return rankLevel(local.bestRank) >= rankLevel(remote.bestRank)
      ? local
      : remote;
  }
  return localTs >= remoteTs ? local : remote;
}

function rankLevel(r: Rank): number {
  return r.tierIdx * 100 + r.subIdx * 33 + r.points;
}

/** Take the highest unlocked HSK level — you never lose access. */
function mergePlacement(
  local: Placement | undefined,
  remote: Placement | undefined,
): Placement | undefined {
  if (!local) return remote;
  if (!remote) return local;
  return {
    unlocked: Math.max(local.unlocked, remote.unlocked) as Placement["unlocked"],
  };
}

/** Prefer side with a real displayName; tie-break on newer completedAt. */
function mergeOnboarding(
  local: OnboardingState | undefined,
  remote: OnboardingState | undefined,
): OnboardingState | undefined {
  if (!local) return remote;
  if (!remote) return local;
  const localHasName = !!local.displayName?.trim();
  const remoteHasName = !!remote.displayName?.trim();
  if (localHasName && !remoteHasName) return local;
  if (!localHasName && remoteHasName) return remote;
  return local.completedAt >= remote.completedAt ? local : remote;
}

function mergeWork(
  local: WorkState | undefined,
  remote: WorkState | undefined,
): WorkState | undefined {
  if (!local) return remote;
  if (!remote) return local;
  // WorkState shape may have a `changedAt` field; fall back to "local wins"
  // since work scenarios are session-scoped and rarely conflict.
  const la = (local as unknown as { changedAt?: number }).changedAt ?? 0;
  const ra = (remote as unknown as { changedAt?: number }).changedAt ?? 0;
  return la >= ra ? local : remote;
}

// ─── Read / write the full bundle locally ─────────────────────────────────

function readLocalBundle(): Bundle {
  return {
    v: SCHEMA_VERSION,
    progress: readProgress(),
    duel: readDuel(),
    placement: readPlacement(),
    onboarding: getOnboarding() ?? undefined,
    work: readWork(),
    lens: getAllLensEntries(),
    streak: getStreakRecord(),
    gamePlays: getAllPlays(),
    wallet: getWalletSnapshot(),
    inventory: getInventorySnapshot(),
  };
}

function writeLocalBundle(b: Bundle) {
  // Order matters: write quietly individual pieces so each system's own
  // event listeners fire and the UI refreshes.
  writeProgress(b.progress);
  if (b.duel) writeDuel(b.duel);
  // placement has no writer in lib/placement — it's set via unlockLevel().
  // We DIY a direct write since merge may have increased unlocked.
  if (b.placement && typeof window !== "undefined") {
    try {
      window.localStorage.setItem("ink.placement.v1", JSON.stringify(b.placement));
      window.dispatchEvent(new Event("ink:placement"));
    } catch {}
  }
  if (b.onboarding) saveOnboarding(b.onboarding);
  // work-state doesn't expose a public writer (mutated only via recordShift /
  // resetWork). For sync we write the merged blob directly and fire the same
  // event the lib does, so subscribers refresh.
  if (b.work && typeof window !== "undefined") {
    try {
      window.localStorage.setItem("ink.work.v1", JSON.stringify(b.work));
      window.dispatchEvent(new Event("ink:work"));
    } catch {}
  }
  // v3 — restore the three new stores from the merged bundle so the
  // user sees their captures, streak, and play counts immediately
  // after a sign-in on a fresh device.
  if (b.lens) setAllLensEntries(b.lens);
  if (b.streak) setStreakRecord(b.streak);
  if (b.gamePlays) setAllPlays(b.gamePlays);
  // v4 — Vault economy.
  if (typeof b.wallet === "number") setWalletSnapshot(b.wallet);
  if (b.inventory) setInventorySnapshot(b.inventory);
}

function mergeGamePlays(
  a: Record<string, number> | undefined,
  b: Record<string, number> | undefined,
): Record<string, number> {
  // Per-game counts — take the MAX across devices. You don't lose plays
  // when you sign in elsewhere, and concurrent plays on two devices
  // converge to the higher count rather than getting silently halved.
  const out: Record<string, number> = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) {
    out[k] = Math.max(out[k] ?? 0, v);
  }
  return out;
}

function mergeBundle(local: Bundle, remote: Bundle): Bundle {
  return {
    v: SCHEMA_VERSION,
    progress: mergeProgress(local.progress, remote.progress ?? emptyProgress),
    duel: mergeDuel(local.duel, remote.duel),
    placement: mergePlacement(local.placement, remote.placement),
    onboarding: mergeOnboarding(local.onboarding, remote.onboarding),
    work: mergeWork(local.work, remote.work),
    lens: mergeLensHistories(local.lens, remote.lens),
    streak: mergeStreakRecords(local.streak, remote.streak),
    gamePlays: mergeGamePlays(local.gamePlays, remote.gamePlays),
    wallet: mergeWallets(local.wallet, remote.wallet),
    inventory: mergeInventories(local.inventory, remote.inventory),
  };
}

// ─── Pull / push ──────────────────────────────────────────────────────────

let pushTimer: ReturnType<typeof setTimeout> | null = null;

export async function pullAndMerge(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { data: session } = await supabase.auth.getSession();
  const user = session.session?.user;
  if (!user) return;

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    setSyncStatus({ kind: "offline" });
    return;
  }

  setSyncStatus({ kind: "pulling" });

  const { data, error } = await supabase
    .from("user_progress")
    .select("data")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    console.error("[ink/sync] pull failed:", error);
    setSyncStatus({ kind: "error", message: error.message, at: Date.now() });
    return;
  }

  // Backwards-compat: old rows just had Progress as `data`. Wrap into a Bundle.
  const raw = data?.data as (Bundle | Progress) | null;
  const remoteBundle: Bundle = !raw
    ? { v: SCHEMA_VERSION, progress: emptyProgress }
    : "progress" in raw
      ? (raw as Bundle)
      : { v: 1, progress: raw as Progress };

  const localBundle = readLocalBundle();
  const merged = mergeBundle(localBundle, remoteBundle);
  writeLocalBundle(merged);

  // Tell CelebrationOverlay that anything new in the just-merged state
  // is from CLOUD IMPORT, not from a real in-app unlock. Without this,
  // a returning user who had HSK 6 unlocked from a past session sees
  // the "HSK 6 unlocked" celebration fire RIGHT after sign-in — every
  // achievement above their local default looks "fresh" to the overlay.
  // Silent-prime tells it to add all currently-unlocked achievements
  // to the "seen" set without playing.
  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("ink:silent-prime"));
    }
  } catch {}

  await pushNow();
}

export async function pushNow(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { data: session } = await supabase.auth.getSession();
  const user = session.session?.user;
  if (!user) return;

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    setSyncStatus({ kind: "offline" });
    return;
  }

  setSyncStatus({ kind: "pushing" });
  const bundle = readLocalBundle();
  const { error } = await supabase.from("user_progress").upsert(
    {
      user_id: user.id,
      data: bundle,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) {
    console.error("[ink/sync] push failed:", error);
    setSyncStatus({ kind: "error", message: error.message, at: Date.now() });
    return;
  }
  setSyncStatus({ kind: "synced", at: Date.now() });
}

export function schedulePush() {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushNow().catch(() => {});
  }, 1500);
}

/**
 * Wire up the cross-tab sync layer.
 *
 * Listens for every `ink:*` event that signals a local state change and
 * debounces a push to Supabase. Returns a cleanup function.
 */
export function startSync(): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => schedulePush();
  const events = [
    "ink:progress",
    "mandarin:progress", // legacy alias — progress.ts still fires this
    "ink:duel",
    "ink:placement",
    "ink:onboarding",
    "ink:work",
    // v3 — push when any of the newly-synced stores changes.
    "ink:lens-history",
    "ink:streak",
    "ink:game-plays",
    // v4 — Vault economy.
    "ink:wallet",
    "ink:inventory",
  ];
  for (const ev of events) window.addEventListener(ev, handler);

  // Online/offline transitions — surface to the SyncChip immediately, and
  // when we come back online, flush whatever was queued during the gap.
  const onOnline = () => {
    setSyncStatus({ kind: "pushing" });
    pushNow().catch(() => {});
  };
  const onOffline = () => setSyncStatus({ kind: "offline" });
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);

  // Initial pull on sign-in / refresh
  pullAndMerge().catch(() => {});
  return () => {
    for (const ev of events) window.removeEventListener(ev, handler);
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
    if (pushTimer) clearTimeout(pushTimer);
  };
}
