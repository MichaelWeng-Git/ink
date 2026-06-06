"use client";

import { useEffect, useState } from "react";

/**
 * 装扮 inventory — outfit ids the user has pulled from packs, plus the
 * currently-equipped slot (single slot for v1).
 *
 * Synced through the cloud bundle (lib/sync.ts) so a sign-in on a new
 * device restores the collection and what the user was wearing.
 */

const KEY = "ink.inventory.v1";
const EVT = "ink:inventory";

type Stored = {
  owned: string[];          // outfit ids
  equipped: string | null;  // outfit id currently worn (single slot)
};

function read(): Stored {
  if (typeof window === "undefined") return { owned: [], equipped: null };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { owned: [], equipped: null };
    const parsed = JSON.parse(raw) as Stored;
    return {
      owned: Array.isArray(parsed.owned) ? parsed.owned : [],
      equipped: typeof parsed.equipped === "string" ? parsed.equipped : null,
    };
  } catch {
    return { owned: [], equipped: null };
  }
}

function write(s: Stored): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

export function getOwned(): string[] {
  return read().owned;
}

export function getEquipped(): string | null {
  return read().equipped;
}

/** Add an outfit id. No-op if already owned. Returns true if new. */
export function addOwned(id: string): boolean {
  const s = read();
  if (s.owned.includes(id)) return false;
  s.owned.push(id);
  write(s);
  return true;
}

/** Equip an owned outfit. Pass null to unequip. */
export function equipOutfit(id: string | null): void {
  const s = read();
  if (id !== null && !s.owned.includes(id)) return;
  s.equipped = id;
  write(s);
}

/** Sync helpers — bundle reads/writes. */
export function getInventorySnapshot(): Stored {
  return read();
}
export function setInventorySnapshot(s: Stored): void {
  write({
    owned: Array.from(new Set(s.owned ?? [])),
    equipped: s.equipped ?? null,
  });
}
/** Union of owned (you don't lose collected items); equipped from
 *  whichever side has one (prefer the side that owns it). */
export function mergeInventories(
  a: Stored | undefined,
  b: Stored | undefined,
): Stored {
  const owned = Array.from(new Set([...(a?.owned ?? []), ...(b?.owned ?? [])]));
  const equipped = a?.equipped && owned.includes(a.equipped)
    ? a.equipped
    : b?.equipped && owned.includes(b.equipped)
      ? b.equipped
      : null;
  return { owned, equipped };
}

/** Reactive hook. */
export function useInventory(): Stored {
  const [s, setS] = useState<Stored>({ owned: [], equipped: null });
  useEffect(() => {
    setS(read());
    const refresh = () => setS(read());
    window.addEventListener(EVT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return s;
}
