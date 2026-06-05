"use client";

import { hapticTap } from "@/lib/haptic";
import type { BoolPrefKey } from "@/lib/settings";
import { usePref } from "@/lib/settings";

/**
 * Reusable label + jade toggle switch row for the settings page.
 * Same visual rhythm as iOS / Duolingo settings: text on the left,
 * track + thumb switch on the right.
 *
 * Wire it straight to a settings pref key — no extra state in the
 * caller. Or pass `value` + `onChange` for ad-hoc bools.
 */
export default function ToggleRow({
  label,
  sub,
  prefKey,
  value,
  onChange,
}: {
  label: string;
  sub?: string;
  prefKey?: BoolPrefKey;
  value?: boolean;
  onChange?: (v: boolean) => void;
}) {
  // Prefer the controlled props if given, otherwise bind to a pref.
  const [prefVal, setPrefVal] = usePref(prefKey ?? "sounds");
  const isControlled = typeof value === "boolean";
  const on = isControlled ? (value as boolean) : prefVal;
  const setOn = (next: boolean) => {
    hapticTap();
    if (onChange) onChange(next);
    if (!isControlled && prefKey) setPrefVal(next);
  };

  return (
    <button
      type="button"
      onClick={() => setOn(!on)}
      role="switch"
      aria-checked={on}
      aria-label={label}
      className="w-full flex items-center gap-4 py-3"
    >
      <div className="flex-1 min-w-0 text-left">
        <div className="text-sm font-bold tracking-tight text-foreground">
          {label}
        </div>
        {sub && (
          <div className="text-xs text-muted-foreground leading-snug">
            {sub}
          </div>
        )}
      </div>
      <span
        aria-hidden
        className="relative shrink-0"
        style={{
          width: 50,
          height: 30,
          borderRadius: 999,
          background: on ? "var(--jade)" : "var(--muted)",
          transition: "background 160ms ease-out",
          boxShadow: on
            ? "inset 0 1px 2px rgba(0,0,0,0.18)"
            : "inset 0 1px 2px rgba(0,0,0,0.12)",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 3,
            left: on ? 23 : 3,
            width: 24,
            height: 24,
            borderRadius: 999,
            background: "white",
            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
            transition: "left 160ms cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        />
      </span>
    </button>
  );
}
