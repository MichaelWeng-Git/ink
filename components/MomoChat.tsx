"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import TapHanzi from "@/components/TapHanzi";
import { readPlacement } from "@/lib/placement";
import {
  useMomoThread,
  OPENER as SHARED_OPENER,
  type Mood,
  type Turn,
} from "@/lib/momo-store";

// MomoChat is the floating-bubble chat panel. It used to manage its
// OWN localStorage thread under `ink.momo.thread.v1` — the SAME key
// that `lib/momo-store.ts` writes for the /momo page's Live tab. Two
// independent state machines on one key meant whichever component
// mounted last would clobber the other's writes, and the user
// reported: "the momo live history is not working it's always
// starting from zero everysingle time".
//
// Fix: share the `useMomoThread()` hook so there is exactly one source
// of truth + one writer. The OPENER greeting is shown as a *visual*
// fallback when the thread is empty (so the bubble isn't blank on
// first open) but never persisted — clearing actually empties the
// store, and starting a real conversation drops the greeting on its
// own as soon as the first turn arrives.
const OPENER_TURN: Turn = SHARED_OPENER;

const MOOD_LABEL: Record<Mood, { zh: string; en: string; tint: string }> = {
  happy:    { zh: "开心", en: "Happy",   tint: "var(--jade)" },
  curious:  { zh: "好奇", en: "Curious", tint: "var(--sky)" },
  thinking: { zh: "在想", en: "Thinking", tint: "var(--plum)" },
  sleepy:   { zh: "困了", en: "Sleepy",  tint: "var(--muted-foreground)" },
  playful:  { zh: "调皮", en: "Playful", tint: "var(--cinnabar)" },
};

// ============ Speech recognition (browser) ============

type SR = {
  start: () => void;
  stop: () => void;
  abort: () => void;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function useSpeechRecognition() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SR | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SR;
      webkitSpeechRecognition?: new () => SR;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    setSupported(true);
    const r = new Ctor();
    r.lang = "zh-CN";
    // Continuous + interim — Typeless-style. User taps to start, taps to
    // stop; we collect everything spoken in between.
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      setTranscript(t);
    };
    r.onend = () => setListening(false);
    r.onerror = (e) => {
      setError(e.error || "speech error");
      setListening(false);
    };
    recRef.current = r;
    return () => {
      try {
        r.abort();
      } catch {}
    };
  }, []);

  const start = () => {
    if (!recRef.current) return;
    setTranscript("");
    setError(null);
    setListening(true);
    try {
      recRef.current.start();
    } catch {
      try {
        recRef.current.abort();
        recRef.current.start();
      } catch {}
    }
  };
  const stop = () => {
    if (!recRef.current) return;
    try {
      recRef.current.stop();
    } catch {}
    setListening(false);
  };

  return { supported, listening, transcript, error, start, stop, setTranscript };
}

// ============ TTS ============

async function speak(text: string) {
  if (typeof window === "undefined") return;
  // Try server-side TTS (better quality)
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      const json = (await res.json()) as { url?: string };
      if (json.url) {
        const audio = new Audio(json.url);
        audio.play().catch(() => {});
        return;
      }
    }
  } catch {}
  // Fallback to SpeechSynthesis
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = 0.95;
  const voices = synth.getVoices();
  const zh = voices.find((v) => v.lang.startsWith("zh"));
  if (zh) u.voice = zh;
  synth.speak(u);
}

// ============ Main ============

export default function MomoChat({ compact = false }: { compact?: boolean } = {}) {
  const [mounted, setMounted] = useState(false);
  // Shared store — same source of truth as the /momo Live + History
  // tabs. Persistence (localStorage + cross-tab `ink:momo-thread`
  // events) lives in `lib/momo-store.ts`; we just consume the hook.
  const { thread: storedThread, appendTurn, clearThread } = useMomoThread();
  const [input, setInput] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [mood, setMood] = useState<Mood>("curious");
  const scrollRef = useRef<HTMLDivElement>(null);
  const speech = useSpeechRecognition();

  // Visual thread = stored turns, OR the static greeting when the
  // user has never spoken to Mò Mò. The greeting is NOT persisted, so
  // the moment a real turn arrives, this collapses to just the stored
  // history.
  const thread: Turn[] = storedThread.length === 0 ? [OPENER_TURN] : storedThread;

  useEffect(() => {
    setMounted(true);
    // Set initial mood from the last assistant turn (if any).
    const lastBot = [...storedThread]
      .reverse()
      .find((t) => t.role === "assistant" && t.mood);
    if (lastBot?.mood) setMood(lastBot.mood);
    else setMood("happy");
    // We only want this to run on mount — re-syncing mood on every
    // storedThread change would override the in-flight thinking/etc.
    // moods set by send().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll
  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [thread, waiting]);

  // Pipe transcript into the input box when listening ends with text
  useEffect(() => {
    if (!speech.listening && speech.transcript) {
      setInput(speech.transcript);
    }
  }, [speech.listening, speech.transcript]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || waiting) return;
      const userTurn: Turn = {
        role: "user",
        content: trimmed,
        ts: Date.now(),
      };
      // Build the outgoing API payload from the *real* stored thread —
      // not from the visual `thread` which may still include the
      // unpersisted OPENER_TURN greeting. We don't want to send the
      // greeting as if it were chat context.
      const nextThread = [...storedThread, userTurn];
      appendTurn(userTurn);
      setInput("");
      speech.setTranscript("");
      setWaiting(true);
      setMood("thinking");

      try {
        const hskLevel = readPlacement().unlocked;
        const res = await fetch("/api/momo", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            messages: nextThread.map((t) => ({
              role: t.role,
              content: t.content,
            })),
            hskLevel,
          }),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => null);
          throw new Error(errBody?.error || `HTTP ${res.status}`);
        }
        const reply = (await res.json()) as {
          hanzi: string;
          pinyin: string;
          en: string;
          mood: Mood;
        };
        appendTurn({
          role: "assistant",
          content: reply.hanzi,
          pinyin: reply.pinyin,
          en: reply.en,
          mood: reply.mood,
          ts: Date.now(),
        });
        setMood(reply.mood);
        // Speak immediately
        void speak(reply.hanzi);
      } catch (e) {
        appendTurn({
          role: "assistant",
          content: "（墨墨好像走神了。再说一次？）",
          en:
            e instanceof Error ? e.message : "Mò Mò drifted off. Try again?",
          mood: "sleepy",
          ts: Date.now(),
        });
        setMood("sleepy");
      } finally {
        setWaiting(false);
      }
    },
    [storedThread, waiting, speech, appendTurn],
  );

  const reset = () => {
    if (!confirm("Clear your chat with 墨墨? Mò Mò will forget everything.")) return;
    // Empties the shared store (which writes [] to localStorage and
    // fires `ink:momo-thread` so the /momo tabs update too). The
    // OPENER greeting reappears automatically because `thread` falls
    // back to it when storedThread is empty.
    clearThread();
    setMood("happy");
  };

  const toggleMic = useCallback(() => {
    if (waiting) return;
    if (speech.listening) {
      // Stop and send what we captured
      speech.stop();
      const text = speech.transcript.trim();
      if (text) {
        void send(text);
      }
    } else {
      speech.start();
    }
  }, [speech, waiting, send]);

  if (!mounted) {
    return <div className="rounded-3xl bg-surface card-float h-[480px]" />;
  }

  const moodMeta = MOOD_LABEL[mood];

  return (
    <div className={compact ? "flex flex-col h-full gap-4" : "space-y-4"}>
      {/* Transcript card — its own header band built in, no floating bits */}
      <section
        className={
          compact
            ? "flex-1 min-h-0 rounded-3xl bg-surface card-float-lg flex flex-col overflow-hidden"
            : "rounded-3xl bg-surface card-float-lg overflow-hidden"
        }
      >
        {/* Header band inside the card */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-4 pb-3 border-b border-foreground/5">
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full"
              style={{ background: moodMeta.tint }}
              aria-hidden
            />
            <span className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground font-bold">
              Mò Mò · {moodMeta.en} · {moodMeta.zh}
            </span>
          </div>
          <button
            type="button"
            onClick={reset}
            className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground/60 hover:text-foreground font-semibold"
            aria-label="Reset chat"
          >
            Clear
          </button>
        </div>

        {/* Transcript body — sized to content with a sensible min, scrolls */}
        <div
          ref={scrollRef}
          className={
            compact
              ? "flex-1 min-h-0 px-5 sm:px-6 py-5 overflow-y-auto"
              : "px-5 sm:px-6 py-5 min-h-[180px] max-h-[420px] overflow-y-auto"
          }
        >
          <div className="space-y-5">
            {thread.map((t, i) => (
              <TranscriptEntry key={i} turn={t} />
            ))}

            {/* Live voice → text */}
            {speech.listening && (
              <div className="fade-in">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground font-bold">
                    You
                  </span>
                  <span
                    className="inline-flex items-center gap-[2px]"
                    aria-label="Listening"
                  >
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="w-[2px] rounded-full bg-foreground/45"
                        style={{
                          height: 6,
                          animation: `pulse-bar 0.9s ease-in-out ${i * 120}ms infinite alternate`,
                        }}
                      />
                    ))}
                  </span>
                </div>
                {speech.transcript ? (
                  <p
                    className="font-hanzi text-base sm:text-lg leading-relaxed text-foreground/90"
                    style={{ fontWeight: 500 }}
                  >
                    {speech.transcript}
                    <span
                      aria-hidden
                      className="inline-block w-[2px] h-[1em] ml-0.5 align-middle bg-foreground/50"
                      style={{ animation: "pulse-bar 1s ease-in-out infinite alternate" }}
                    />
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    说点什么——会自动变成文字。
                  </p>
                )}
              </div>
            )}

            {/* Mò Mò thinking */}
            {waiting && (
              <div>
                <div className="text-[10px] uppercase tracking-[0.28em] text-plum-deep font-bold mb-1.5">
                  Thinking
                </div>
                <div className="flex items-center gap-[3px]" aria-label="Thinking">
                  <span className="w-1.5 h-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: "120ms" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: "240ms" }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Controls card — mic + text input grouped in one panel */}
      <section className="rounded-3xl bg-surface card-float px-5 sm:px-6 pt-6 pb-5 shrink-0">
        {/* Big tap-to-talk mic */}
        {speech.supported && (
          <div className="flex flex-col items-center gap-2.5 mb-4">
            <button
              type="button"
              onClick={toggleMic}
              disabled={waiting}
              className="relative grid place-items-center select-none disabled:opacity-40 disabled:cursor-not-allowed transition-transform active:scale-95"
              style={{
                width: 68,
                height: 68,
                borderRadius: "50%",
                background: speech.listening ? "var(--cinnabar)" : "var(--foreground)",
                color: "white",
                boxShadow: speech.listening
                  ? "0 0 0 10px color-mix(in oklab, var(--cinnabar) 18%, transparent), 0 12px 32px -8px color-mix(in oklab, var(--cinnabar) 70%, transparent)"
                  : "0 8px 24px -8px rgba(20,20,30,0.35), inset 0 1px 0 rgba(255,255,255,0.18)",
              }}
              aria-label={speech.listening ? "Stop and send" : "Tap to talk"}
            >
              {speech.listening ? (
                <span
                  aria-hidden
                  className="block rounded-xl"
                  style={{ width: 20, height: 20, background: "white" }}
                />
              ) : (
                <MicIcon />
              )}
              {speech.listening && (
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full"
                  style={{
                    border: "2px solid var(--cinnabar)",
                    animation: "mic-ring 1.4s ease-out infinite",
                  }}
                />
              )}
            </button>
            <div className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground font-bold">
              {speech.listening
                ? "Tap to send · 说完点一下"
                : waiting
                  ? "Mò Mò is thinking…"
                  : "Tap to talk · 语音转文字"}
            </div>
          </div>
        )}

        {/* Text fallback / nuance — divider above + thin row */}
        {speech.supported && (
          <div className="flex items-center gap-3 mb-3" aria-hidden>
            <span className="h-px flex-1 bg-foreground/8" />
            <span className="text-[9px] uppercase tracking-[0.32em] text-muted-foreground/60 font-semibold">
              或者
            </span>
            <span className="h-px flex-1 bg-foreground/8" />
          </div>
        )}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(input);
              }
            }}
            placeholder={speech.supported ? "打字给墨墨…" : "用中文说点什么…"}
            disabled={waiting || speech.listening}
            className="flex-1 h-10 px-4 rounded-full bg-background border border-border text-sm font-hanzi tracking-wide focus-visible:outline-none focus-visible:border-foreground/40 disabled:opacity-40"
            style={{ fontWeight: 500 }}
          />
          <button
            type="button"
            onClick={() => void send(input)}
            disabled={waiting || !input.trim() || speech.listening}
            className="inline-flex items-center justify-center h-10 px-4 rounded-full bg-foreground text-background text-xs font-bold disabled:opacity-30 shrink-0"
          >
            Send
          </button>
        </div>
      </section>

      {speech.error && (
        <div
          className="rounded-xl px-3 py-2 text-xs"
          style={{
            background: "color-mix(in oklab, var(--cinnabar) 8%, transparent)",
            color: "var(--cinnabar-deep)",
            border: "1px solid color-mix(in oklab, var(--cinnabar) 30%, transparent)",
          }}
        >
          {speech.error === "not-allowed"
            ? "请允许使用麦克风。"
            : `识别出问题：${speech.error}`}
        </div>
      )}
    </div>
  );
}

function fmtTime(ts: number): string {
  if (!ts) return "";
  const d = new Date(ts);
  const today = new Date();
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  if (sameDay) return `${hh}:${mm}`;
  return `${d.getMonth() + 1}/${d.getDate()} · ${hh}:${mm}`;
}

function TranscriptEntry({ turn }: { turn: Turn }) {
  const isYou = turn.role === "user";
  const moodMeta = turn.mood ? MOOD_LABEL[turn.mood] : null;
  return (
    <div>
      <div className="flex items-center gap-2 mb-1.5">
        <span
          className="text-[10px] uppercase tracking-[0.28em] font-bold"
          style={{
            color: isYou
              ? "var(--muted-foreground)"
              : moodMeta
                ? moodMeta.tint
                : "var(--plum-deep)",
          }}
        >
          {isYou ? "You" : `墨墨 · ${moodMeta?.en ?? "Mò Mò"}`}
        </span>
        {turn.ts > 0 && (
          <span className="text-[10px] text-muted-foreground/60 font-mono tabular-nums">
            {fmtTime(turn.ts)}
          </span>
        )}
      </div>
      <p
        className="font-hanzi text-base sm:text-lg leading-relaxed text-foreground/90"
        style={{ fontWeight: 500 }}
      >
        <TapHanzi text={turn.content} />
      </p>
      {turn.pinyin && (
        <p className="text-[11px] text-muted-foreground tracking-wide mt-1 tabular-nums">
          {turn.pinyin}
        </p>
      )}
      {turn.en && (
        <p className="text-[12px] text-foreground/60 italic mt-1">
          {turn.en}
        </p>
      )}
    </div>
  );
}

function MicIcon() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}
