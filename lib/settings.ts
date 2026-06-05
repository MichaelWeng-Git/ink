"use client";

import { useEffect, useState } from "react";

/**
 * Lightweight per-device preference store. Booleans only — anything
 * structured belongs elsewhere. Read/write through the helpers so the
 * UI updates reactively via `usePref()`.
 */

const EVT = "ink:settings";

export type BoolPrefKey =
  | "sounds"
  | "haptics"
  | "autoplay" // auto-play pronunciation on answer reveal
  | "ttsHq" // high-quality (OpenAI) TTS — already used in lib/speak.ts
  | "notifs" // push notifications (placeholder until web push wired)
  | "showPinyin"
  | "showEnglish";

const KEY = (k: BoolPrefKey) => `ink.pref.${k}`;

const DEFAULTS: Record<BoolPrefKey, boolean> = {
  sounds: true,
  haptics: true,
  autoplay: true,
  ttsHq: true,
  notifs: false,
  showPinyin: true,
  showEnglish: true,
};

export function getPref(k: BoolPrefKey): boolean {
  if (typeof window === "undefined") return DEFAULTS[k];
  try {
    const raw = window.localStorage.getItem(KEY(k));
    if (raw === "1") return true;
    if (raw === "0") return false;
    return DEFAULTS[k];
  } catch {
    return DEFAULTS[k];
  }
}

export function setPref(k: BoolPrefKey, v: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY(k), v ? "1" : "0");
    window.dispatchEvent(new Event(EVT));
  } catch {}
}

export function usePref(k: BoolPrefKey): [boolean, (v: boolean) => void] {
  const [v, setV] = useState<boolean>(DEFAULTS[k]);
  useEffect(() => {
    setV(getPref(k));
    const handler = () => setV(getPref(k));
    window.addEventListener(EVT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(EVT, handler);
      window.removeEventListener("storage", handler);
    };
  }, [k]);
  return [
    v,
    (next: boolean) => {
      setPref(k, next);
      setV(next);
    },
  ];
}
