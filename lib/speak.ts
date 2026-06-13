"use client";

// Unified speech: tries server-side OpenAI TTS first (high quality + cached),
// falls back to browser SpeechSynthesis if the API isn't available.
//
// The HQ choice is per-device (localStorage). Settings page exposes the toggle.

const HQ_KEY = "ink.tts.hq";
const MUTE_KEY = "ink.tts.muted.v1";
const MUTE_EVT = "ink:tts-muted";

// in-memory URL cache for the session
const urlCache = new Map<string, string>();

// Cap the TTS cache — every blob: entry is real memory that lives
// until revoked, and a long study session can speak hundreds of
// distinct phrases. Evict oldest-inserted once we pass the cap, and
// revoke blob URLs on the way out (CDN https: URLs don't need it).
const URL_CACHE_MAX = 40;
function cacheUrl(text: string, url: string): void {
  if (urlCache.size >= URL_CACHE_MAX) {
    const oldest = urlCache.keys().next().value;
    if (oldest !== undefined) {
      const old = urlCache.get(oldest);
      urlCache.delete(oldest);
      if (old?.startsWith("blob:")) {
        try { URL.revokeObjectURL(old); } catch {}
      }
    }
  }
  urlCache.set(text, url);
}
let pendingAudio: HTMLAudioElement | null = null;

export function isHqEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const v = window.localStorage.getItem(HQ_KEY);
    if (v === "1") return true;
    if (v === "0") return false;
    return true; // default: on (will silently fall back if no API key)
  } catch {
    return true;
  }
}

export function setHqEnabled(on: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HQ_KEY, on ? "1" : "0");
  } catch {}
}

// ─── Global mute ─────────────────────────────────────────────────
// User on a bus / in a meeting can flip this without losing the chat
// log. speak() / speakAndWait() check it before each playback —
// muting mid-utterance also stops the current audio. Persists in
// localStorage; emits `ink:tts-muted` so UI chips can re-render.

export function isTtsMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setTtsMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (muted) window.localStorage.setItem(MUTE_KEY, "1");
    else window.localStorage.removeItem(MUTE_KEY);
    window.dispatchEvent(new Event(MUTE_EVT));
  } catch {}
  if (muted) {
    // Kill any audio that's currently playing so muting feels
    // INSTANT, not "ok but let it finish this sentence first".
    try { pendingAudio?.pause(); } catch {}
    try { window.speechSynthesis?.cancel?.(); } catch {}
  }
}

function browserSpeak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "zh-CN";
  utter.rate = 0.85;
  const voices = window.speechSynthesis.getVoices();
  const zh = voices.find((v) => v.lang.toLowerCase().startsWith("zh"));
  if (zh) utter.voice = zh;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

function playUrl(url: string) {
  pendingAudio?.pause();
  const audio = new Audio(url);
  audio.crossOrigin = "anonymous";
  audio.play().catch(() => {});
  pendingAudio = audio;
}

async function hqSpeak(text: string): Promise<boolean> {
  const cached = urlCache.get(text);
  if (cached) {
    playUrl(cached);
    return true;
  }
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return false;
    const ct = res.headers.get("content-type") ?? "";
    if (ct.includes("application/json")) {
      const data = await res.json();
      if (typeof data.url !== "string") return false;
      cacheUrl(text, data.url);
      playUrl(data.url);
      return true;
    } else if (ct.includes("audio/")) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      cacheUrl(text, url);
      playUrl(url);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function speak(text: string) {
  const t = text.trim();
  if (!t) return;
  // Honour global mute. The chat / lesson UI still shows the text;
  // only the audio is suppressed.
  if (isTtsMuted()) return;

  if (!isHqEnabled()) {
    browserSpeak(t);
    return;
  }

  hqSpeak(t).then((ok) => {
    if (!ok) browserSpeak(t);
  });
}

/**
 * Awaitable speak. Resolves when audio playback finishes (or
 * synthesis-onend fires for the fallback). Used by Mò Mò Live so the
 * mic only opens AFTER the greeting finishes playing.
 *
 * Tries the OpenAI gpt-4o-mini-tts route first (high quality, natural
 * voice). Falls back to browser SpeechSynthesis (robotic but
 * universal) if the API key is missing or the network fails.
 */
export async function speakAndWait(
  text: string,
  opts?: { onStart?: () => void },
): Promise<void> {
  const t = text.trim();
  if (!t) return;
  // Muted → silently resolve. Callers (e.g. Mò Mò Live) treat
  // playback completion as "ok, my turn to listen again" and the
  // muted user still expects that loop to continue.
  if (isTtsMuted()) {
    opts?.onStart?.();
    return;
  }

  if (isHqEnabled()) {
    const url = await hqGetUrl(t);
    if (url) {
      await playAndWait(url, opts?.onStart);
      return;
    }
  }
  await browserSpeakAndWait(t, opts?.onStart);
}

async function hqGetUrl(text: string): Promise<string | null> {
  const cached = urlCache.get(text);
  if (cached) return cached;
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (ct.includes("application/json")) {
      const data = await res.json();
      if (typeof data.url !== "string") return null;
      cacheUrl(text, data.url);
      return data.url;
    }
    if (ct.includes("audio/")) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      cacheUrl(text, url);
      return url;
    }
    return null;
  } catch {
    return null;
  }
}

function playAndWait(url: string, onStart?: () => void): Promise<void> {
  return new Promise((resolve) => {
    pendingAudio?.pause();
    const audio = new Audio(url);
    audio.crossOrigin = "anonymous";
    // Fire onStart the moment audio actually begins (after buffering).
    // Caller uses this to sync subtitle reveal with voice output.
    audio.onplay = () => onStart?.();
    // Settle exactly once, then detach handlers AND stop the element.
    // Without this, an onerror during a network blip resolves the
    // promise, the caller moves on — then the connection recovers and
    // the orphaned element starts PLAYING anyway, bleeding audio from
    // the previous screen into the next one.
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      audio.onended = null;
      audio.onerror = null;
      try { audio.pause(); } catch {}
      resolve();
    };
    audio.onended = settle;
    audio.onerror = settle;
    audio.play().catch(settle);
    pendingAudio = audio;
  });
}

function browserSpeakAndWait(text: string, onStart?: () => void): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onStart?.();
      return resolve();
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-CN";
    utter.rate = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const zh = voices.find((v) => v.lang.toLowerCase().startsWith("zh"));
    if (zh) utter.voice = zh;
    utter.onstart = () => onStart?.();
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  });
}
