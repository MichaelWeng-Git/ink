"use client";

import { useEffect } from "react";
import { dueWords } from "@/lib/progress";

const REMINDERS_KEY = "mandarin.reminders";
const LAST_FIRED_KEY = "mandarin.reminder.last-fired";
const COOLDOWN_HOURS = 6;

// Fires a browser notification at most once every COOLDOWN_HOURS, when the
// user has reminders enabled and there are due cards waiting. Mounted once
// at the root layout level.
export default function ReviewReminder() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    let enabled = false;
    try {
      enabled = window.localStorage.getItem(REMINDERS_KEY) === "1";
    } catch {}
    if (!enabled) return;

    const due = dueWords();
    if (due.length === 0) return;

    let lastFired = 0;
    try {
      lastFired = Number(window.localStorage.getItem(LAST_FIRED_KEY)) || 0;
    } catch {}
    if (Date.now() - lastFired < COOLDOWN_HOURS * 3600 * 1000) return;

    try {
      new Notification("Ink · Cards due", {
        body: `${due.length} ${due.length === 1 ? "card is" : "cards are"} ready for review.`,
        icon: "/favicon.ico",
        tag: "mandarin-review",
      });
      window.localStorage.setItem(LAST_FIRED_KEY, String(Date.now()));
    } catch {}
  }, []);

  return null;
}
