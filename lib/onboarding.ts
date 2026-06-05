"use client";

const KEY = "ink.onboarding.v1";

export type OnboardingState = {
  goal:
    | "curiosity"
    | "travel"
    | "family"
    | "heritage"
    | "exam"
    | "work"
    | "school"
    | "other";
  minutesPerDay: 5 | 10 | 20 | 30;
  startingLevel?: "new" | "basic" | "hsk1" | "hsk2plus";
  displayName: string;
  completedAt: number;
};

export function getOnboarding(): OnboardingState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingState;
  } catch {
    return null;
  }
}

export function saveOnboarding(state: OnboardingState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    window.dispatchEvent(new Event("ink:onboarding"));
  } catch {}
}

export function isOnboarded(): boolean {
  if (typeof window === "undefined") return false;
  // Direct signal — they completed/dismissed the wizard.
  if (getOnboarding() !== null) return true;
  // Lenient signals — if any of these exist, the user has clearly used
  // the app before. Don't trap them with the wizard again after a cache
  // clear or fresh device. Treats placement / lesson progress / duel /
  // word progress as "you've been here, you're fine."
  try {
    const hints = [
      "ink.placement.v1",
      "mandarin.progress.v1",
      "ink.duel.v1",
      "ink.work.v1",
    ];
    for (const k of hints) {
      if (window.localStorage.getItem(k)) return true;
    }
  } catch {}
  return false;
}

export function dismissOnboarding() {
  // Mark a no-op completion so we stop nagging
  saveOnboarding({
    goal: "other",
    minutesPerDay: 10,
    displayName: "",
    completedAt: Date.now(),
  });
}
