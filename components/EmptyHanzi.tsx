"use client";

/**
 * EmptyHanzi — a single decorative ink-stroke hanzi for empty-state
 * screens. Watermark behind the headline, semi-transparent, brand-safe.
 *
 * Why this exists: bare "Nothing here." text on a cream page reads like
 * a 404. A large washed-out hanzi adds character + reinforces the
 * theme — the app is literally about brushwork. User feedback (audit
 * #11): "Empty state 配水墨字装饰".
 *
 * Use a character that LOOKS like the state, not just any hanzi:
 *   无  (none / nothing) — for "no results" / vault empty
 *   净  (clean / clear)  — for cleared queues
 *   静  (quiet / still)  — for inboxes / notifications
 *   始  (start)          — for "haven't started yet"
 *   空  (empty)          — generic
 *
 * Color/tone respects light & dark — uses CSS vars + low opacity.
 */
export default function EmptyHanzi({
  char = "空",
  size = 260,
  color,
}: {
  char?: string;
  size?: number;
  /** Override the watermark colour. Defaults to a low-opacity cinnabar
   *  on light mode and a cinnabar that reads on the paper-night surface
   *  in dark mode (set via CSS var). */
  color?: string;
}) {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -55%)",
        fontFamily: "var(--font-hanzi-sans), 'PingFang SC', sans-serif",
        fontSize: size,
        fontWeight: 800,
        lineHeight: 1,
        color: color ?? "color-mix(in srgb, var(--cinnabar) 12%, transparent)",
        userSelect: "none",
        pointerEvents: "none",
        whiteSpace: "nowrap",
        letterSpacing: "-0.04em",
      }}
    >
      {char}
    </div>
  );
}
