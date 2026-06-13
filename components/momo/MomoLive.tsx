"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import InkBuddy from "@/components/InkBuddy";
import { useInventory } from "@/lib/inventory";
import { outfitById } from "@/lib/outfits";
import { OutfitGlyph } from "@/components/OutfitGlyphs";
import VoiceMeter from "@/components/momo/VoiceMeter";
import { readPlacement } from "@/lib/placement";
import { useVoiceCapture } from "@/lib/voice-capture";
import { hapticTap } from "@/lib/haptic";
import { speakAndWait, isTtsMuted, setTtsMuted } from "@/lib/speak";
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

// Idle greeting bubble lives near Mò Mò when nothing's happening yet —
// random one-liner so the page isn't dead silent before the first
// turn. Restored after a one-turn deletion mistake (user clarified:
// "not that one, like the one that says how do i order a coffee" —
// the starter chips were the thing to delete, not this bubble).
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
  // Read the equipped charm so the user sees the outfit they picked
  // up in the Vault actually decorate Mò Mò here. User: "the charm
  // need to go on the icon of the momo live page on momo".
  const inv = useInventory();
  const equippedOutfit = inv.equipped ? outfitById(inv.equipped) : null;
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
      // Tick the Daily Quest "momo" box — one real exchange counts.
      void import("@/lib/daily-quest").then((m) => m.markQuest("momo"));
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
        // 18-second hard timeout — if Claude or the network hangs,
        // we'd rather surface "didn't catch that, try again" than
        // leave the user staring at three thinking dots forever.
        // AbortController + race so the request gets cleanly killed
        // (no zombie fetch still in flight after the catch fires).
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 18_000);
        let res: Response;
        try {
          res = await fetch("/api/momo", {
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
            signal: controller.signal,
          });
        } finally {
          window.clearTimeout(timeoutId);
        }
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
        // Differentiate timeout vs. other errors. Timeout = "took
        // too long, try again" (most likely a transient hiccup the
        // user can retry past). Other = generic recovery copy.
        const isTimeout =
          e instanceof DOMException && e.name === "AbortError";
        appendTurn({
          role: "assistant",
          content: isTimeout
            ? "嗯…我想得有点慢，再问我一遍？"
            : "嗯…我没听清。再说一遍？",
          pinyin: isTimeout
            ? "ńg… wǒ xiǎng de yǒu diǎn màn, zài wèn wǒ yī biàn?"
            : "ńg… wǒ méi tīng qīng. Zài shuō yī biàn?",
          en: isTimeout
            ? "Took me a moment — ask me again?"
            : "Hmm… didn't catch that.",
          mood: "thinking",
          ts: Date.now(),
        });
        // Brief banner so the user knows it was a real issue, not
        // Mò Mò being coy. Auto-clears.
        setErrorBanner(
          isTimeout
            ? "Mò Mò took too long. Try again."
            : "Mò Mò couldn't reply. Try again.",
        );
        setTimeout(() => setErrorBanner(null), 4500);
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
      {/* Mute toggle — top-right of the Mò Mò card. Public-place
          safety net so users don't get their Mò Mò reply blasted on
          a bus. State persists in localStorage; the speaker icon
          flips to a struck-through version when muted. */}
      <MuteToggle />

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
          className="grid place-items-center relative"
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
          {/* Equipped charm — held in Mò Mò's lower-right "hand"
              area. User: "装扮加在陌陌脸上, 连陌陌自己都看不清是
              怎么回事". Earlier I parked it dead-center on the
              chest, which blocked the eyes. New position: outside
              the silhouette to the lower-right, smaller, with a thin
              tether line implying "held". */}
          {equippedOutfit && (
            <span
              aria-hidden
              className="absolute"
              style={{
                bottom: "8%",
                right: "4%",
                width: 38,
                height: 38,
                borderRadius: "50%",
                background: equippedOutfit.tint,
                display: "grid",
                placeItems: "center",
                boxShadow:
                  "inset 0 -2px 4px rgba(0,0,0,0.18), 0 6px 12px -3px rgba(0,0,0,0.3), 0 0 0 2.5px rgba(255,255,255,0.92)",
              }}
            >
              <OutfitGlyph id={equippedOutfit.id} size={24} />
            </span>
          )}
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

      {/* Status row — keeps "Reading you…" and the thinking dots so
          the user knows Mò Mò is alive, but the BIG hanzi subtitle
          that used to render lastAssistant.content here is GONE.
          User: "把这些字幕都删掉" + "他完全没有在语音跟我的感觉，根
          本就不开口说话". Reading along with subtitles broke the
          voice-call illusion and made it feel like a chat window.
          The actual reply now goes only to audio. Long-press the
          mascot or open the History tab to see what was said. */}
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
        {state === "speaking" && (
          <div
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] font-bold"
            style={{ color: prefs.tint, opacity: 0.85 }}
          >
            <span aria-hidden style={{ fontSize: 14 }}>🔊</span>
            Mò Mò is speaking
          </div>
        )}
      </div>

      {typeMode && <div style={{ height: 80 + kbHeight }} aria-hidden />}

      {/* Starter prompt chips deleted per user — "delete the help word
          for Mò Mò" / "the few sentences below the momo". The chips
          were meant to lower the first-message barrier (tap a sample
          question to send), but the user finds them noisy and prefers
          the mascot + "Ask anything" CTA carry the page on their own.
          The mic + Ask-anything button still cover voice + text entry. */}

      {/* "Ask anything" cinnabar button deleted per user — they read
          it as a redundant prompt cluttering the space below Mò Mò.
          Voice-first means the mascot ITSELF is the entry point: tap
          → talk → done. For users who'd rather type (or whose mic is
          blocked), the small text-mode link below stays as a quiet
          secondary affordance — small grey text, doesn't compete with
          the mascot. */}
      {!typeMode && (
        // Type button — honey/cinnabar Duolingo-style 3D pill.
        // User: "上次那个 type 的黄色不是做得挺好的吗，现在为什么又
        // 没了？" + "你直接搞成 type 就好了". Restored the 4px hard
        // ledge tactile feel and dropped the "or" prefix.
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
          className="press mt-3 inline-flex items-center justify-center gap-1.5 h-11 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{
            background: "var(--cinnabar)",
            boxShadow: "0 4px 0 var(--cinnabar-deep)",
          }}
          aria-label="Type instead of voice"
        >
          <span aria-hidden style={{ fontSize: 14, lineHeight: 1 }}>✎</span>
          Type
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

/**
 * Mute toggle — small absolute-positioned pill in the top-right of
 * Mò Mò Live. Click toggles ink.tts.muted; the icon flips between
 * speaker and speaker-with-slash so a glance tells you the state.
 *
 * Persists across reloads (lib/speak handles storage); re-renders
 * on the cross-tab `ink:tts-muted` event so muting in one tab
 * mirrors to the others.
 */
function MuteToggle() {
  const [muted, setMuted] = useState<boolean>(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    setMuted(isTtsMuted());
    const refresh = () => setMuted(isTtsMuted());
    window.addEventListener("ink:tts-muted", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:tts-muted", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        hapticTap();
        setTtsMuted(!muted);
        setMuted(!muted);
      }}
      aria-pressed={muted}
      aria-label={muted ? "Unmute Mò Mò's voice" : "Mute Mò Mò's voice"}
      // User: "建议把它做成黄色的，有那种真实按钮的感觉". Solid
      // honey/cinnabar pill with 4px hard ledge — same tactile feel
      // as the Duolingo CTA buttons. Pressed (muted) state uses the
      // deep tone + an inset shadow so it reads as "pushed in".
      className="press absolute z-10 grid place-items-center"
      style={{
        top: 8,
        right: 10,
        width: 40,
        height: 40,
        borderRadius: 999,
        background: muted ? "var(--cinnabar-deep)" : "var(--cinnabar)",
        color: "#fff",
        border: "none",
        boxShadow: muted
          ? "0 1px 0 var(--cinnabar-deep), inset 0 2px 4px rgba(0,0,0,0.25)"
          : "0 4px 0 var(--cinnabar-deep)",
        transform: muted ? "translateY(2px)" : "translateY(0)",
        transition: "transform 80ms ease-out, box-shadow 80ms ease-out",
      }}
    >
      {muted ? (
        // Speaker with slash
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </svg>
      ) : (
        // Speaker with waves
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      )}
    </button>
  );
}
