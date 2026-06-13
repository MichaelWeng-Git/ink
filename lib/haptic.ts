/**
 * Tiny haptic + sound feedback helpers. Mirrors the "Duolingo feel":
 * a soft buzz on tap, a chirpy double-buzz on correct, a heavier
 * triple-buzz on wrong.
 *
 * navigator.vibrate is a real iOS Safari nope on most builds (Apple
 * has historically ignored the spec) — Android does honor it. We call
 * it unconditionally and rely on the no-op fallback. Visual press
 * effects (CSS `:active`) carry the iOS side.
 *
 * Keep these calls cheap and synchronous — they fire on the same
 * event handler that updates state. Never await anything here.
 */

function isHapticsEnabled(): boolean {
  // Honour the Settings "Haptic feedback" toggle (writes
  // `ink.pref.haptics`, default ON). Without this read, the switch
  // looked functional but every hapticTap()/hapticSuccess()/etc.
  // still fired — toggling it off did nothing.
  if (typeof localStorage === "undefined") return true;
  try {
    return localStorage.getItem("ink.pref.haptics") !== "0";
  } catch {
    return true;
  }
}

function vibrate(pattern: number | number[]): void {
  if (typeof navigator === "undefined") return;
  if (!isHapticsEnabled()) return;
  // Spec types vibrate as accepting `VibratePattern` (number | number[]),
  // but TS lib.dom currently narrows to Iterable<number> in some Node
  // versions. Cast through unknown to dodge the lib mismatch.
  const nav = navigator as unknown as { vibrate?: (p: number | number[]) => boolean };
  if (typeof nav.vibrate !== "function") return;
  try {
    nav.vibrate(pattern);
  } catch {
    // Some browsers throw if vibrate is called outside a user gesture.
    // Silently ignore — this is purely a polish layer.
  }
}

/** Soft tap — for button presses, card flips. */
export function hapticTap(): void {
  vibrate(8);
}

/** Affirmative — correct answer, lesson complete. */
export function hapticSuccess(): void {
  vibrate([12, 40, 18]);
}

/** Negative — wrong answer, life lost. */
export function hapticError(): void {
  vibrate([35, 60, 35]);
}

/** Heavy — big milestone (rank up, perfect round). */
export function hapticTriumph(): void {
  vibrate([20, 50, 20, 50, 60]);
}
