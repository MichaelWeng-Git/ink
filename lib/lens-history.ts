"use client";

import { useEffect, useState } from "react";

/**
 * Lens history — every word you've identified via the camera, kept
 * on-device in localStorage. Lets /profile show a "你拍过 N 个单词"
 * gallery without needing a server table for v1.
 *
 * If we later want cross-device, we can push this to Supabase. For
 * now localStorage is fine — entries are tiny (~150 bytes each).
 */

const KEY = "ink.lens.history.v1";
const EVT = "ink:lens-history";
const MAX_ENTRIES = 200;

export type LensEntry = {
  /** stable id (timestamp + random suffix is fine) */
  id: string;
  hanzi: string;
  pinyin: string;
  en: string;
  /** epoch ms */
  ts: number;
  /** optional thumbnail data URL — kept SMALL (<= 50KB) or omitted */
  thumb?: string;
};

function read(): LensEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as LensEntry[]) : [];
  } catch {
    return [];
  }
}

function write(entries: LensEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event(EVT));
  } catch {
    // localStorage full → drop oldest until it fits
    try {
      const cut = Math.max(20, Math.floor(entries.length / 2));
      window.localStorage.setItem(KEY, JSON.stringify(entries.slice(-cut)));
      window.dispatchEvent(new Event(EVT));
    } catch {}
  }
}

export function recordLens(entry: Omit<LensEntry, "id" | "ts">) {
  const list = read();
  const next: LensEntry = {
    ...entry,
    id: `${Date.now().toString(36)}-${Math.floor((Date.now() * 7) % 36 ** 4).toString(36)}`,
    ts: Date.now(),
  };
  // Dedupe by hanzi — if same word captured again, refresh ts
  // instead of stacking another entry.
  const filtered = list.filter((e) => e.hanzi !== entry.hanzi);
  filtered.push(next);
  // Cap memory
  const capped = filtered.slice(-MAX_ENTRIES);
  write(capped);
}

export function getLensHistory(): LensEntry[] {
  return read();
}

/** Reactive hook — returns the history newest-first. */
export function useLensHistory(): LensEntry[] {
  const [items, setItems] = useState<LensEntry[]>([]);
  useEffect(() => {
    const refresh = () => setItems([...read()].reverse());
    refresh();
    window.addEventListener(EVT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return items;
}

/** Hook returning count only — lighter than the full history. */
export function useLensCount(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    const refresh = () => setN(read().length);
    refresh();
    window.addEventListener(EVT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return n;
}
