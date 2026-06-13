/**
 * Synthesized UI sounds via the Web Audio API — no asset files, no
 * network, tiny. This is half of the "juice" that makes a learning app
 * feel like Duolingo: a crisp chime on correct, a soft thunk on wrong,
 * a little fanfare on complete.
 *
 * All calls are no-ops until the first user gesture (browsers block
 * audio before that), and respect a persisted mute flag so the user
 * can silence it.
 */

const MUTE_KEY = "ink.sound.muted";

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    // Resume if a gesture suspended/blocked it
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function isMuted(): boolean {
  if (typeof localStorage === "undefined") return false;
  // Two sources of truth — historical legacy and Settings UI:
  //  - `ink.sound.muted` is the original direct-mute key (setMuted()).
  //  - `ink.pref.sounds` is the unified prefs key the Settings page
  //    Sound-effects toggle writes through (lib/settings.ts). The two
  //    never spoke to each other — flipping the Settings switch did
  //    nothing because we only read the legacy key here. Honour BOTH:
  //    if either says "off", we're muted.
  try {
    if (localStorage.getItem(MUTE_KEY) === "1") return true;
    if (localStorage.getItem("ink.pref.sounds") === "0") return true;
  } catch {}
  return false;
}

export function setMuted(m: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, m ? "1" : "0");
  } catch {}
}

/**
 * Play a single tone. freq in Hz, start offset in s, dur in s.
 * Uses a short attack/decay envelope so it sounds like a soft mallet,
 * not a harsh beep.
 */
function tone(
  a: AudioContext,
  freq: number,
  startAt: number,
  dur: number,
  opts: { type?: OscillatorType; peak?: number } = {},
) {
  // EVERYTHING in here must be try/catch'd. iOS Safari's Web Audio is
  // famously fragile — context can be suspended, locked, or in some
  // versions throw on .start() with InvalidStateError. If that bubbles
  // up to the caller (an onClick handler), the rest of the click logic
  // never runs and the button silently does nothing. That bug took
  // hours to find — keep this paranoid.
  try {
    const { type = "sine", peak = 0.18 } = opts;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, a.currentTime + startAt);

    const t0 = a.currentTime + startAt;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(gain);
    gain.connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // swallow — sound is pure polish, never a blocker
  }
}

// Defensive wrapper used by every public sound* — never lets a Web
// Audio failure escape into the caller's onClick handler.
function safe(fn: () => void): void {
  try { fn(); } catch {}
}

/** Correct — bright rising two-note chime (a perfect fifth-ish). */
export function soundCorrect(): void {
  safe(() => {
    if (isMuted()) return;
    const a = audio();
    if (!a) return;
    tone(a, 660, 0, 0.16, { type: "triangle", peak: 0.16 });
    tone(a, 990, 0.07, 0.22, { type: "triangle", peak: 0.18 });
  });
}

/** Wrong — low soft double thunk, not punishing. */
export function soundWrong(): void {
  safe(() => {
    if (isMuted()) return;
    const a = audio();
    if (!a) return;
    tone(a, 196, 0, 0.18, { type: "sine", peak: 0.2 });
    tone(a, 146, 0.09, 0.22, { type: "sine", peak: 0.18 });
  });
}

/** Combo milestone — quick three-note sparkle. */
export function soundCombo(): void {
  safe(() => {
    if (isMuted()) return;
    const a = audio();
    if (!a) return;
    tone(a, 784, 0, 0.1, { type: "triangle", peak: 0.14 });
    tone(a, 988, 0.06, 0.1, { type: "triangle", peak: 0.14 });
    tone(a, 1319, 0.12, 0.18, { type: "triangle", peak: 0.16 });
  });
}

/** Lesson complete — little ascending fanfare. */
export function soundComplete(): void {
  safe(() => {
    if (isMuted()) return;
    const a = audio();
    if (!a) return;
    const notes = [523, 659, 784, 1047]; // C E G C
    notes.forEach((f, i) => tone(a, f, i * 0.11, 0.32, { type: "triangle", peak: 0.17 }));
  });
}

/** Soft tap — for primary button presses. */
export function soundTap(): void {
  safe(() => {
    if (isMuted()) return;
    const a = audio();
    if (!a) return;
    tone(a, 440, 0, 0.06, { type: "sine", peak: 0.08 });
  });
}
