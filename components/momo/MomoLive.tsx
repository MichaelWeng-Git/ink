"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import InkBuddy from "@/components/InkBuddy";
import VoiceMeter from "@/components/momo/VoiceMeter";
import { readPlacement } from "@/lib/placement";
import { useVoiceCapture } from "@/lib/voice-capture";
import { hapticTap } from "@/lib/haptic";
import { speakAndWait } from "@/lib/speak";
import { getSupabase } from "@/lib/supabase";
import {
  useMomoThread,
  useMomoPrefs,
  type Turn,
  type Mood,
} from "@/lib/momo-store";

/**
 * Live tab — final ChatGPT-style voice loop.
 *
 *   tap (idle)    → MediaRecorder starts → arms open, 5-bar voice
 *                   meter live, transcript pending
 *   tap (listening) → MediaRecorder stops → blob uploaded to
 *                   /api/transcribe (Whisper) → text sent to
 *                   /api/momo (Claude) → reply played via
 *                   /api/tts (OpenAI TTS).
 *
 * No more browser SpeechRecognition. iOS Safari's built-in was
 * unreliable (auto-closes after silence, frequently never opens,
 * poor Chinese accuracy). Whisper-1 over the wire is the same
 * pipeline ChatGPT uses and works everywhere.
 */

type State = "idle" | "listening" | "transcribing" | "thinking" | "speaking";

const IDLE_GREETINGS = [
  "How's your day today?",
  "What's on your agenda?",
  "What's up?",
  "Tell me anything.",
  "Got a sec to chat?",
];
function pickGreeting() {
  return IDLE_GREETINGS[Math.floor((Date.now() / 1000) % IDLE_GREETINGS.length)];
}

const speak = speakAndWait;

export default function MomoLive() {
  const { thread, appendTurn } = useMomoThread();
  const { prefs } = useMomoPrefs();
  const capture = useVoiceCapture();
  const [state, setState] = useState<State>("idle");
  const [typeMode, setTypeMode] = useState(false);
  const [input, setInput] = useState("");
  const [kbHeight, setKbHeight] = useState(0);
  const [pressing, setPressing] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const greetingRef = useRef<string>(pickGreeting());

  const lastTurn = thread[thread.length - 1];
  const lastAssistant = lastTurn?.role === "assistant" ? lastTurn : undefined;
  const mood: Mood = lastAssistant?.mood ?? "happy";
  const armsOpen = pressing || state === "listening";

  // Keyboard height tracking for the docked input
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => {
      const diff = window.innerHeight - vv.height - vv.offsetTop;
      setKbHeight(diff > 50 ? diff : 0);
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    update();
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  // ── Send text to Mò Mò API + speak reply ─────────────────────
  const sendText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) {
        setState("idle");
        return;
      }
      const userTurn: Turn = { role: "user", content: trimmed, ts: Date.now() };
      appendTurn(userTurn);
      setState("thinking");
      try {
        const hskLevel = readPlacement().unlocked;
        // Grab the signed-in user's id so the server can load/store
        // long-term memories about this specific user. Anonymous users
        // still get conversation (memory just won't persist).
        let userId: string | null = null;
        try {
          const sb = getSupabase();
          if (sb) {
            const { data } = await sb.auth.getUser();
            userId = data.user?.id ?? null;
          }
        } catch {}
        const res = await fetch("/api/momo", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            messages: [...thread, userTurn].map((t) => ({
              role: t.role,
              content: t.content,
            })),
            hskLevel,
            tone: prefs.tone,
            userId,
          }),
        });
        if (!res.ok) throw new Error("send failed");
        const reply = (await res.json()) as {
          hanzi: string;
          pinyin: string;
          en: string;
          mood: Mood;
        };
        // Sync subtitle with audio. User: "字幕出来很久，音频才会播放".
        // Strategy: defer appendTurn until audio actually starts
        // playing (speakAndWait's onStart callback fires on the
        // <audio> 'play' event). If audio NEVER starts within 2.5s
        // (TTS failed, autoplay blocked, network slow), fall back to
        // showing the text anyway so the user is never staring at a
        // silent screen with no reply.
        let shown = false;
        const showText = () => {
          if (shown) return;
          shown = true;
          appendTurn({
            role: "assistant",
            content: reply.hanzi,
            pinyin: reply.pinyin,
            en: reply.en,
            mood: reply.mood,
            ts: Date.now(),
          });
        };
        const fallbackTimer = window.setTimeout(showText, 2500);
        setState("speaking");
        await speakAndWait(reply.hanzi, {
          onStart: () => {
            window.clearTimeout(fallbackTimer);
            showText();
          },
        });
        // Safety net — if onStart never fired AND timeout was cleared
        // somehow, paint the text now.
        window.clearTimeout(fallbackTimer);
        showText();
      } catch (e) {
        console.error("[momo] sendText error", e);
        appendTurn({
          role: "assistant",
          content: "嗯…我没听清。再说一遍？",
          pinyin: "ńg… wǒ méi tīng qīng. Zài shuō yī biàn?",
          en: "Hmm… didn't catch that.",
          mood: "thinking",
          ts: Date.now(),
        });
      } finally {
        setState("idle");
      }
    },
    [thread, appendTurn, prefs.tone],
  );

  // ── Start recording ──────────────────────────────────────────
  const startListening = useCallback(async () => {
    if (state !== "idle") return;
    if (!capture.supported) {
      setTypeMode(true);
      return;
    }
    setState("listening");
    const ok = await capture.start();
    if (!ok) {
      setState("idle");
      setTypeMode(true);
    }
  }, [state, capture]);

  // ── Stop + transcribe + send ─────────────────────────────────
  const stopListening = useCallback(async () => {
    if (state !== "listening") return;
    setState("transcribing");
    const blob = await capture.stop();
    if (!blob) {
      setState("idle");
      return;
    }
    try {
      const form = new FormData();
      form.append("audio", blob);
      const res = await fetch("/api/transcribe", { method: "POST", body: form });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const msg =
          errBody?.error?.includes("OPENAI_API_KEY")
            ? "Voice transcription is not configured. Set OPENAI_API_KEY on the server."
            : `Voice transcription failed (${res.status}).`;
        setErrorBanner(msg);
        setState("idle");
        // Auto-clear banner after 6s so it doesn't haunt the page
        setTimeout(() => setErrorBanner(null), 6000);
        return;
      }
      const data = (await res.json()) as { text?: string };
      const text = (data.text ?? "").trim();
      if (!text) {
        setErrorBanner("Couldn't hear anything. Try again.");
        setState("idle");
        setTimeout(() => setErrorBanner(null), 4000);
        return;
      }
      await sendText(text);
    } catch (e) {
      console.error("[momo] transcribe error", e);
      setErrorBanner("Network error. Try again.");
      setState("idle");
      setTimeout(() => setErrorBanner(null), 4000);
    }
  }, [state, capture, sendText]);

  const onPressDown = () => {
    hapticTap();
    setPressing(true);
  };
  const onPressUp = () => {
    setPressing(false);
    if (state === "listening") {
      void stopListening();
    } else if (state === "idle") {
      void startListening();
    }
  };
  const onPressCancel = () => setPressing(false);

  const mascotAnim =
    state === "listening"
      ? "momo-listening 0.9s ease-in-out infinite"
      : state === "transcribing" || state === "thinking"
        ? "momo-thinking 1.4s ease-in-out infinite"
        : state === "speaking"
          ? "momo-speaking 0.45s ease-in-out infinite"
          : "momo-breathe 3.2s ease-in-out infinite";

  return (
    <div
      className="relative flex flex-col items-center text-center -mx-5 sm:-mx-6 px-5 sm:px-6 pt-1 pb-3 overflow-hidden rounded-3xl"
      style={{
        background: `radial-gradient(circle at 50% 35%, ${prefs.tint}26 0%, ${prefs.tint}08 35%, transparent 65%)`,
      }}
    >
      <Headline state={state} />

      {/* Error banner — surfaces failures (Whisper config, network,
          silent recording) the user would otherwise misread as "Mò Mò
          ignored me". Auto-dismisses after a few seconds. */}
      {errorBanner && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 w-full max-w-sm rounded-2xl px-4 py-2.5 text-sm font-bold text-center"
          style={{
            background: "var(--cinnabar-soft)",
            color: "var(--cinnabar-deep)",
            border: "1px solid var(--cinnabar)",
          }}
        >
          {errorBanner}
        </div>
      )}

      {/* Idle greeting bubble — only when no assistant reply yet */}
      {state === "idle" && !lastAssistant && (
        <div className="relative mt-1 mb-0">
          <div
            className="px-3 py-1.5 rounded-2xl text-[13px] font-bold tracking-tight"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--foreground)",
              boxShadow: "0 6px 14px -6px rgba(13,17,36,0.18)",
            }}
          >
            {greetingRef.current}
          </div>
          <div
            aria-hidden
            className="absolute left-1/2"
            style={{
              bottom: -7,
              width: 14,
              height: 14,
              transform: "translateX(-50%) rotate(45deg)",
              background: "var(--surface)",
              borderRight: "1px solid var(--border)",
              borderBottom: "1px solid var(--border)",
            }}
          />
        </div>
      )}

      <button
        type="button"
        onPointerDown={onPressDown}
        onPointerUp={onPressUp}
        onPointerCancel={onPressCancel}
        onPointerLeave={onPressCancel}
        aria-label={state === "listening" ? "Stop listening" : "Start talking"}
        // User: "那个 type 按键也得滑下去才能看到，中间空了很大的
        // 空间". Mascot margin was my-6 (48px total) — chopped to
        // my-2 (16px). Mascot shrunk from 260→220 too. Combined
        // with the voice-meter / status compressions below, this
        // pulls the Type button up into the visible area.
        className="my-0 grid place-items-center bg-transparent border-0 p-0"
        style={{
          // Mascot back to FULL size. User asked for tighter SPACING
          // between rows, not a smaller Mò Mò. Spacing is now tight
          // (my-0, no min-h-70vh, no empty Headline placeholder) —
          // the mascot itself stays the visual anchor.
          width: 240,
          height: 240,
          transform: pressing ? "scale(0.85)" : "scale(1)",
          filter: pressing
            ? `drop-shadow(0 4px 10px ${prefs.tint}aa) brightness(1.15) saturate(1.2)`
            : `drop-shadow(0 22px 32px ${prefs.tint}66)`,
          transition: pressing
            ? "transform 70ms cubic-bezier(0.4,0,0.2,1), filter 70ms ease-out"
            : "transform 220ms cubic-bezier(0.34,1.56,0.64,1), filter 220ms ease-out",
          touchAction: "manipulation",
          WebkitTapHighlightColor: "transparent",
          WebkitTouchCallout: "none",
          WebkitUserSelect: "none",
          userSelect: "none",
          cursor: "pointer",
        }}
      >
        <span
          aria-hidden
          className="grid place-items-center"
          style={{
            animation: mascotAnim,
            animationPlayState: pressing ? "paused" : "running",
          }}
        >
          <InkBuddy
            size={220}
            mood={mood}
            tint={prefs.tint}
            pressed={armsOpen}
          />
        </span>
      </button>

      {/* Voice meter — only renders WHEN listening; no reserved
          slot when idle. Was h-10 always-on which wasted 40px of
          vertical space and pushed Type button below the fold. */}
      {state === "listening" && (
        <div className="mt-1 mb-1">
          <VoiceMeter level={capture.level} tint={prefs.tint} />
        </div>
      )}

      {/* Reply area — now supports ChatGPT-style longer answers.
          User can ask "how do you say X" or "what is Y" and get a
          multi-sentence answer. Scrollable so the whole page doesn't
          have to grow. */}
      <div className="w-full max-w-md px-4">
        {state === "transcribing" && (
          <div className="text-sm text-muted-foreground">Reading you…</div>
        )}
        {state === "thinking" && (
          <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <span className="momo-dot" />
            <span className="momo-dot momo-dot-2" />
            <span className="momo-dot momo-dot-3" />
          </div>
        )}
        {(state === "speaking" || state === "idle") && lastAssistant && (
          <div
            className="font-hanzi text-lg sm:text-xl leading-relaxed overflow-y-auto"
            style={{
              fontWeight: 500,
              maxHeight: "30dvh",
              whiteSpace: "pre-wrap",
            }}
          >
            {lastAssistant.content}
          </div>
        )}
      </div>

      {typeMode && <div style={{ height: 80 + kbHeight }} aria-hidden />}

      {/* Starter prompt chips — only when the conversation hasn't begun
          (no thread yet) and we're not already typing. Lowers the
          first-message barrier: user doesn't have to think of what to
          ask Mò Mò; tap a chip → it sends straight away. Disappears as
          soon as the first turn lands so we don't keep nagging. */}
      {!typeMode && state === "idle" && thread.length === 0 && (
        <div className="w-full max-w-md px-4 mt-2 mb-1 flex flex-wrap justify-center gap-1.5">
          {[
            // User: "delete the what does something something mean" —
            // removed the 内卷 chip. Three remaining starter prompts
            // cover the same range (translate / how-to / culture).
            "How do I order coffee?",
            "Translate “I’m tired” to Chinese",
            "Teach me one idiom",
          ].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                hapticTap();
                void sendText(p);
              }}
              className="press inline-flex items-center h-8 px-3 rounded-full text-[12px] font-bold transition-colors"
              style={{
                background: "var(--surface)",
                color: "var(--foreground)",
                border: "1px solid var(--border)",
                boxShadow: "0 3px 0 var(--border)",
              }}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {!typeMode && (
        <button
          type="button"
          onClick={() => {
            setTypeMode(true);
            requestAnimationFrame(() => {
              setTimeout(() => {
                inputRef.current?.focus();
                inputRef.current?.scrollIntoView({ block: "center" });
              }, 50);
            });
          }}
          className="press mt-1 inline-flex items-center justify-center h-11 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{
            background: "var(--cinnabar)",
            boxShadow: "0 5px 0 var(--cinnabar-deep)",
          }}
        >
          Ask anything
        </button>
      )}

      {typeMode && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendText(input);
            setInput("");
          }}
          className="fixed left-0 right-0 z-40 px-4"
          style={{
            bottom: kbHeight > 0
              ? `${kbHeight + 8}px`
              : "calc(env(safe-area-inset-bottom, 0px) + 12px)",
            transition: "bottom 120ms ease-out",
          }}
        >
          <div
            className="mx-auto max-w-md flex gap-2 p-2 rounded-3xl"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              boxShadow: "0 12px 28px -10px rgba(13, 17, 36, 0.35)",
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => {
                setTimeout(() => {
                  inputRef.current?.scrollIntoView({ block: "center" });
                }, 250);
              }}
              placeholder="问任何问题 · Ask anything…"
              autoFocus
              enterKeyHint="send"
              className="flex-1 h-11 px-4 rounded-2xl bg-background text-base focus-visible:outline-none"
              style={{ border: "1px solid var(--border)" }}
            />
            <button
              type="submit"
              disabled={!input.trim() || state === "thinking"}
              className="press h-11 px-5 rounded-2xl text-white text-sm font-extrabold disabled:opacity-50"
              style={{ background: "var(--foreground)" }}
            >
              Send
            </button>
            <button
              type="button"
              onClick={() => {
                setTypeMode(false);
                inputRef.current?.blur();
              }}
              aria-label="Close keyboard"
              className="h-11 w-9 grid place-items-center text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>
        </form>
      )}

      <style jsx>{`
        @keyframes momo-breathe {
          0%, 100% { transform: scale(1) translateY(0); }
          50% { transform: scale(1.04) translateY(-3px); }
        }
        @keyframes momo-listening {
          0%, 100% { transform: scale(1.06); }
          50% { transform: scale(1.14); }
        }
        @keyframes momo-thinking {
          0%, 100% { transform: rotate(-4deg) scale(1.02); }
          50% { transform: rotate(4deg) scale(1.02); }
        }
        @keyframes momo-speaking {
          0%, 100% { transform: scale(1.06) translateY(0); }
          50% { transform: scale(1.12) translateY(-5px); }
        }
        .momo-dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--muted-foreground);
          animation: momo-dotpulse 1.2s ease-in-out infinite;
        }
        .momo-dot-2 { animation-delay: 0.15s; }
        .momo-dot-3 { animation-delay: 0.3s; }
        @keyframes momo-dotpulse {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.7); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

function Headline({ state }: { state: State }) {
  const text =
    state === "listening"
      ? "I'm listening."
      : state === "transcribing"
        ? "Reading you…"
        : state === "thinking"
          ? ""
          : state === "speaking"
            ? "Talking back…"
            : "";
  // No reserved height when there's no headline — saves 32px of
  // empty space at the top in idle / thinking states.
  if (!text) return null;
  return (
    <h2
      className="text-3xl sm:text-4xl tracking-tight pt-2"
      style={{
        fontWeight: 800,
        letterSpacing: "-0.02em",
        color: "var(--foreground)",
      }}
    >
      {text}
    </h2>
  );
}
