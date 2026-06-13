"use client";

import { useEffect } from "react";
import { startStreakHeartbeat } from "@/lib/notifications";

/**
 * Tiny mount-once wrapper that boots the streak-reminder heartbeat.
 *
 * Why a component (not just calling it from layout.tsx directly):
 *   - layout.tsx is a Server Component. The heartbeat must run in the
 *     browser (touches Notification API + setInterval).
 *   - Wrapping in a "use client" component lets us put it in the
 *     server-rendered tree without dragging the whole layout into the
 *     client.
 *
 * The heartbeat itself (lib/notifications.ts) is conservative:
 *   - Does nothing unless the user opted in via Settings → Daily reminder
 *   - Only fires after 19:00 local time
 *   - Only fires if streak is live AND user hasn't practiced today
 *   - Only fires once per day
 *
 * So mounting this is safe even for users who never enable notifications.
 */
export default function StreakHeartbeatMount() {
  useEffect(() => {
    const stop = startStreakHeartbeat();
    return stop;
  }, []);
  return null;
}
