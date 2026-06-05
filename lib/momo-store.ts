"use client";

import { useEffect, useState, useCallback } from "react";

// Shared store for Mò Mò state across the 3 tabs (Live / History /
// Customize). Single source of truth — both Live and History read the
// same thread; Customize writes prefs that drive the InkBuddy on all
// tabs.

export type Mood = "happy" | "curious" | "thinking" | "sleepy" | "playful";

export type Turn = {
  role: "user" | "assistant";
  content: string;
  pinyin?: string;
  en?: string;
  mood?: Mood;
  ts: number;
};

export type MomoPrefs = {
  /** Mascot accent color (CSS var or hex). */
  tint: string;
  /** Conversational style — feeds the system prompt. */
  tone: "warm" | "playful" | "strict";
};

export const DEFAULT_PREFS: MomoPrefs = {
  tint: "var(--cinnabar)",
  tone: "warm",
};

const THREAD_KEY = "ink.momo.thread.v1";
const PREFS_KEY = "ink.momo.prefs.v1";
const MAX_HISTORY = 50;

export const OPENER: Turn = {
  role: "assistant",
  content: "你好！我是墨墨。今天怎么样？",
  pinyin: "Nǐ hǎo! Wǒ shì Mò Mò. Jīn tiān zěn me yàng?",
  en: "Hi! I'm Mò Mò. How's today?",
  mood: "happy",
  ts: 0,
};

function readThread(): Turn[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(THREAD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Turn[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeThread(t: Turn[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THREAD_KEY, JSON.stringify(t.slice(-MAX_HISTORY)));
    window.dispatchEvent(new Event("ink:momo-thread"));
  } catch {}
}

function readPrefs(): MomoPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) } as MomoPrefs;
  } catch {
    return DEFAULT_PREFS;
  }
}

function writePrefs(p: MomoPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
    window.dispatchEvent(new Event("ink:momo-prefs"));
  } catch {}
}

/** Hook — full conversation thread, persisted + cross-tab reactive. */
export function useMomoThread(): {
  thread: Turn[];
  setThread: (t: Turn[]) => void;
  appendTurn: (t: Turn) => void;
  clearThread: () => void;
} {
  const [thread, setThreadState] = useState<Turn[]>([]);

  useEffect(() => {
    setThreadState(readThread());
    const handler = () => setThreadState(readThread());
    window.addEventListener("ink:momo-thread", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("ink:momo-thread", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const setThread = useCallback((t: Turn[]) => {
    setThreadState(t);
    writeThread(t);
  }, []);

  const appendTurn = useCallback((turn: Turn) => {
    setThreadState((prev) => {
      const next = [...prev, turn];
      writeThread(next);
      return next;
    });
  }, []);

  const clearThread = useCallback(() => {
    setThreadState([]);
    writeThread([]);
  }, []);

  return { thread, setThread, appendTurn, clearThread };
}

/** Hook — user's Mò Mò appearance + tone preferences. */
export function useMomoPrefs(): {
  prefs: MomoPrefs;
  setPrefs: (p: Partial<MomoPrefs>) => void;
} {
  const [prefs, setPrefsState] = useState<MomoPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    setPrefsState(readPrefs());
    const handler = () => setPrefsState(readPrefs());
    window.addEventListener("ink:momo-prefs", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("ink:momo-prefs", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const setPrefs = useCallback((patch: Partial<MomoPrefs>) => {
    setPrefsState((prev) => {
      const next = { ...prev, ...patch };
      writePrefs(next);
      return next;
    });
  }, []);

  return { prefs, setPrefs };
}
