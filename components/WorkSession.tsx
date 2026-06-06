"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Choice, Customer, Shop, Turn } from "@/lib/work-scenarios";
import { readWork, recordShift } from "@/lib/work-state";

type Phase = "intro" | "chat" | "customer-done" | "shift-done";

type ChatEntry =
  | { from: "customer"; text: string; pinyin?: string; voice?: boolean }
  | { from: "you"; text: string; pinyin?: string; correct: boolean; feedback?: string }
  | { from: "system"; text: string };

// ============ Speech recognition (browser, free) ============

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
    r.continuous = false;
    r.interimResults = true;
    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) {
        t += e.results[i][0].transcript;
      }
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
      // Already running — restart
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

/**
 * Score how well a recognized utterance matches a target reply. Strips
 * whitespace and punctuation, then measures shared character overlap weighted
 * by sequence order.
 */
function matchScore(transcript: string, target: string): number {
  const clean = (s: string) =>
    s.replace(/[\s.,!?;:，。？！；：、""''「」]/g, "").toLowerCase();
  const t = clean(transcript);
  const g = clean(target);
  if (!t.length || !g.length) return 0;
  const tChars = [...t];
  const gChars = new Set(g);
  let shared = 0;
  for (const c of tChars) if (gChars.has(c)) shared++;
  // Two-sided: shared as fraction of target AND as fraction of transcript
  const recall = shared / g.length;
  const precision = shared / tChars.length;
  return 0.6 * recall + 0.4 * precision;
}

function bestChoice(transcript: string, choices: Choice[]): { idx: number; score: number } {
  let best = { idx: 0, score: 0 };
  choices.forEach((c, idx) => {
    const s = matchScore(transcript, c.text);
    if (s > best.score) best = { idx, score: s };
  });
  return best;
}

function speak(text: string) {
  if (typeof window === "undefined") return;
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = 0.92;
  // Try to pick a Chinese voice if available
  const voices = synth.getVoices();
  const zh =
    voices.find((v) => v.lang.startsWith("zh") && v.localService) ||
    voices.find((v) => v.lang.startsWith("zh"));
  if (zh) u.voice = zh;
  synth.speak(u);
}

export default function WorkSession({ shop }: { shop: Shop }) {
  const [customerIdx, setCustomerIdx] = useState(0);
  const [turnIdx, setTurnIdx] = useState(0);
  const [chat, setChat] = useState<ChatEntry[]>([]);
  const [phase, setPhase] = useState<Phase>("intro");
  const [perCustomerCorrect, setPerCustomerCorrect] = useState<number[]>([]);
  const [currentCustomerCorrect, setCurrentCustomerCorrect] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const persistedShiftRef = useRef(false);
  const speech = useSpeechRecognition();
  const [voiceMatch, setVoiceMatch] = useState<{ idx: number; score: number } | null>(null);

  const customer = shop.customers[customerIdx];
  const turn: Turn | undefined = customer?.turns[turnIdx];
  const replyCount = useMemo(
    () => customer?.turns.filter((t) => t.kind === "reply").length ?? 0,
    [customer],
  );

  // Auto-scroll chat to bottom on new entry
  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [chat]);

  // Persist the completed shift exactly once
  useEffect(() => {
    if (phase !== "shift-done" || persistedShiftRef.current) return;
    persistedShiftRef.current = true;
    const customerResults = shop.customers.map((c, i) => {
      const replies = c.turns.filter((t) => t.kind === "reply").length;
      const correct = perCustomerCorrect[i] ?? 0;
      const stars = replies === 0 ? 0 : Math.round((correct / replies) * 3);
      return { customerId: c.id, stars };
    });
    const tips = shop.customers.reduce((sum, c, i) => {
      const correct = perCustomerCorrect[i] ?? 0;
      return sum + correct * c.difficulty * 2;
    }, 0);
    const totalStars = customerResults.reduce((s, r) => s + r.stars, 0);
    const totalReplies = shop.customers.reduce(
      (n, c) => n + c.turns.filter((t) => t.kind === "reply").length,
      0,
    );
    const totalCorrect = perCustomerCorrect.reduce((a, b) => a + b, 0);
    recordShift({
      shopId: shop.id,
      tips,
      stars: totalStars,
      correctReplies: totalCorrect,
      totalReplies,
      customerResults,
    });
  }, [phase, shop, perCustomerCorrect]);

  // Reset the persisted flag when player restarts
  useEffect(() => {
    if (phase === "intro" && customerIdx === 0) {
      persistedShiftRef.current = false;
    }
  }, [phase, customerIdx]);

  // Make sure SpeechSynthesis voices are loaded (Chromium quirk)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.speechSynthesis) return;
    window.speechSynthesis.getVoices();
    const handler = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", handler);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", handler);
    };
  }, []);

  // When we land on a customer-text/voice turn, drop it into chat
  // automatically — AND auto-advance to the next turn so the reply UI
  // shows up.
  //
  // BUG fixed: user reported repeatedly "点击接电话还是不行". Real
  // root cause (not the answer button, not the tab bar — but THIS):
  // after answering, turn 0 is a customer-voice. We added it to chat
  // but never incremented turnIdx, so the gate `isReplyTurn` stayed
  // false and the user was stuck staring at the customer's bubble
  // with no choices to pick. The phone call literally "didn't work"
  // because there was no second beat to it.
  //
  // Fix: schedule turnIdx++ after the customer's message has had time
  // to land (voice: ~2.4s for TTS to play; text: ~1.2s to read).
  useEffect(() => {
    if (phase !== "chat" || !turn) return;
    if (turn.kind === "customer-text" || turn.kind === "customer-voice") {
      setChat((c) => [
        ...c,
        {
          from: "customer",
          text: turn.text,
          pinyin: turn.pinyin,
          voice: turn.kind === "customer-voice",
        },
      ]);
      const isVoice = turn.kind === "customer-voice";
      // Auto-play voice line shortly after landing
      const speakTimer = isVoice
        ? window.setTimeout(() => speak(turn.text), 200)
        : 0;
      // Auto-advance to next turn so reply choices appear without the
      // user having to do anything. Reduced from 2400ms→1600ms because
      // iOS Safari blocks autoplay TTS — waiting 2.4s for a sound that
      // never plays makes the page feel frozen. 1.6s is enough to
      // register "the customer said something" before reply UI fades in.
      const advanceTimer = window.setTimeout(
        () => {
          setTurnIdx((idx) => {
            const next = idx + 1;
            if (next >= customer.turns.length) {
              setPhase("customer-done");
              return idx;
            }
            return next;
          });
        },
        isVoice ? 1600 : 1000,
      );
      return () => {
        if (speakTimer) window.clearTimeout(speakTimer);
        window.clearTimeout(advanceTimer);
      };
    }
  }, [phase, customerIdx, turnIdx, turn, customer.turns.length]);

  // ─── VOICE-MATCH HOOKS — HOISTED ABOVE ALL EARLY RETURNS ─────────
  // These two useEffects used to live way below, after the phase-based
  // `return` blocks for intro / shift-done / customer-done. That made
  // the hook count change between renders — phase=intro ran 5 hooks,
  // phase=chat ran 7 — which threw React error #310 ("Rendered more
  // hooks than during the previous render") and crashed /work entirely
  // with the "That didn't work" page. Hoisting them up here, before
  // any conditional return, keeps the hook order stable across every
  // phase. The voice mode itself is still disabled (voiceMode = false
  // below); these effects just keep the SR state coherent.
  const isReplyTurnTop = turn?.kind === "reply";
  useEffect(() => {
    if (!isReplyTurnTop || !turn || turn.kind !== "reply") {
      setVoiceMatch(null);
      return;
    }
    if (!speech.transcript) {
      setVoiceMatch(null);
      return;
    }
    const best = bestChoice(speech.transcript, turn.choices);
    setVoiceMatch(best);
  }, [speech.transcript, isReplyTurnTop, turn]);

  useEffect(() => {
    setVoiceMatch(null);
    speech.setTranscript("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnIdx, customerIdx]);

  // ---------- Phase: intro ----------
  if (phase === "intro") {
    const visits =
      readWork().shops[shop.id]?.customerVisits[customer.id]?.visits ?? 0;
    return (
      <IntroCard
        shop={shop}
        customer={customer}
        customerNum={customerIdx + 1}
        total={shop.customers.length}
        visits={visits}
        onStart={() => {
          setChat([{ from: "system", text: customer.intro }]);
          setPhase("chat");
          setTurnIdx(0);
          setCurrentCustomerCorrect(0);
        }}
      />
    );
  }

  // ---------- Phase: shift-done ----------
  if (phase === "shift-done") {
    return (
      <ShiftDone
        shop={shop}
        perCustomerCorrect={perCustomerCorrect}
        onReplay={() => {
          setCustomerIdx(0);
          setTurnIdx(0);
          setChat([]);
          setPerCustomerCorrect([]);
          setCurrentCustomerCorrect(0);
          setPhase("intro");
        }}
      />
    );
  }

  // ---------- Phase: customer-done ----------
  if (phase === "customer-done") {
    const stars = Math.round((currentCustomerCorrect / replyCount) * 3);
    const isLast = customerIdx + 1 >= shop.customers.length;
    return (
      <CustomerDone
        customer={customer}
        stars={stars}
        correct={currentCustomerCorrect}
        total={replyCount}
        isLast={isLast}
        onNext={() => {
          const updated = [...perCustomerCorrect, currentCustomerCorrect];
          setPerCustomerCorrect(updated);
          if (isLast) {
            setPhase("shift-done");
            return;
          }
          setCustomerIdx((i) => i + 1);
          setTurnIdx(0);
          setChat([]);
          setCurrentCustomerCorrect(0);
          setPhase("intro");
        }}
      />
    );
  }

  // ---------- Phase: chat ----------
  const advanceTurn = (correct: boolean) => {
    if (correct) setCurrentCustomerCorrect((n) => n + 1);
    // Move to next turn; if no more turns, finish this customer
    const nextTurnIdx = turnIdx + 1;
    if (nextTurnIdx >= customer.turns.length) {
      setPhase("customer-done");
    } else {
      setTurnIdx(nextTurnIdx);
    }
  };

  const onPick = (choice: Choice) => {
    setChat((c) => [
      ...c,
      {
        from: "you",
        text: choice.text,
        pinyin: choice.pinyin,
        correct: choice.correct,
        feedback: choice.feedback,
      },
    ]);
    window.setTimeout(() => advanceTurn(choice.correct), 700);
  };

  const isReplyTurn = turn?.kind === "reply";
  // Voice panel disabled entirely — see note above the (now hoisted)
  // voice-match useEffect.
  const voiceMode = false;

  // Per-channel conversation view. User: "现在只有一个打电话的功能，
  // 打字的内容你也得加上" + "得按照打电话的形式". Phone calls now
  // render as an actual call screen (deep ink frame, big avatar, call
  // timer, captioned line). Text and voice-msg render as a heavy
  // iMessage-style thread on a dark device frame.
  const channel = customer.channel;
  const isPhone = channel === "phone";

  return (
    <div className="space-y-3 fade-in">
      {/* Heavy ink header — replaces the airy cream surface. Pure ink
          panel, cream text, hard ledge shadow. Reads as "phone status
          bar / shop register row", not a website widget. */}
      <header
        className="flex items-center gap-3 rounded-2xl p-3"
        style={{
          background: "var(--foreground)",
          color: "var(--background)",
          boxShadow:
            "0 8px 18px -6px rgba(13,17,36,0.55), inset 0 1px 0 rgba(255,255,255,0.08)",
        }}
      >
        <button
          type="button"
          onClick={() => setPhase("intro")}
          className="press inline-flex items-center justify-center h-8 px-3 rounded-full text-[11px] font-extrabold tracking-tight shrink-0"
          style={{
            background: "rgba(255,255,255,0.12)",
            color: "var(--background)",
            border: "1px solid rgba(255,255,255,0.16)",
          }}
          aria-label="Back to intro"
        >
          ← Back
        </button>
        <CustomerAvatar customer={customer} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="text-sm font-extrabold tracking-tight truncate">
              {customer.name}
            </div>
            <ChannelChip channel={customer.channel} />
          </div>
          <div
            className="text-[10px] tabular-nums"
            style={{ color: "rgba(245,239,222,0.55)" }}
          >
            {customerIdx + 1} / {shop.customers.length} ·{" "}
            {"★".repeat(customer.difficulty)}
            {"☆".repeat(5 - customer.difficulty)}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowTranslation((s) => !s)}
          className="text-[10px] uppercase tracking-[0.18em] font-bold transition-colors"
          style={{ color: "rgba(245,239,222,0.55)" }}
        >
          {showTranslation ? "Hide en" : "Show en"}
        </button>
      </header>

      {/* Channel-specific conversation surface */}
      {isPhone ? (
        <PhoneCallSurface
          chat={chat}
          customer={customer}
          phase={phase}
          isReplyTurn={isReplyTurn}
          showTranslation={showTranslation}
          onReplay={(t) => speak(t)}
          scrollRef={scrollRef}
        />
      ) : (
        <TextThreadSurface
          chat={chat}
          customer={customer}
          channel={channel}
          showTranslation={showTranslation}
          onReplay={(t) => speak(t)}
          scrollRef={scrollRef}
        />
      )}

      {/* Reply choices — heavier styling: dark outline, full-width
          black-shadow ledge, white inset highlight. No more pastel chip
          look. Same logic as before. */}
      {isReplyTurn && turn && turn.kind === "reply" && (
        <div className="space-y-2.5">
          {turn.prompt && (
            <div
              className="text-[10px] uppercase tracking-[0.22em] font-extrabold px-1"
              style={{ color: "var(--cinnabar-deep)" }}
            >
              {turn.prompt}
            </div>
          )}

          {/* Voice panel — gated by voiceMode (currently false) */}
          {voiceMode && (
            <VoicePanel
              speech={speech}
              voiceMatch={voiceMatch}
              choices={turn.choices}
              onConfirm={() => {
                if (
                  voiceMatch &&
                  voiceMatch.score >= 0.4 &&
                  turn.kind === "reply"
                ) {
                  onPick(turn.choices[voiceMatch.idx]);
                }
              }}
            />
          )}

          <div className="space-y-2">
            {turn.choices.map((c, i) => {
              const isMatched =
                voiceMatch && voiceMatch.idx === i && voiceMatch.score >= 0.4;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onPick(c)}
                  className="press block w-full text-left rounded-2xl p-3.5 transition-shadow"
                  style={{
                    background: "var(--surface)",
                    border: isMatched
                      ? "2px solid var(--jade)"
                      : "2px solid var(--foreground)",
                    boxShadow: isMatched
                      ? "0 4px 0 var(--jade-deep)"
                      : "0 4px 0 var(--foreground)",
                  }}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="font-extrabold tracking-tight flex-1 font-hanzi"
                      style={{ fontSize: 17, fontWeight: 700, color: "var(--foreground)" }}
                    >
                      {c.text}
                    </div>
                    {isMatched && (
                      <span className="text-[10px] uppercase tracking-[0.18em] text-jade-deep font-bold whitespace-nowrap">
                        match ✓
                      </span>
                    )}
                  </div>
                  {c.pinyin && (
                    <div
                      className="text-[11px] tabular-nums mt-0.5"
                      style={{ color: "rgba(13,17,36,0.55)" }}
                    >
                      {c.pinyin}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// PhoneCallSurface — when channel = "phone"
// ═══════════════════════════════════════════════════════════════════

/**
 * Real-feeling phone call screen. Deep ink gradient panel, pulsing
 * avatar in the middle, call timer ticking at the top, customer's
 * latest spoken line as a subtitle near the bottom.
 *
 * The avatar pulses rings while the customer is "speaking" (any
 * customer-* turn just appended) and goes quiet otherwise. Mimics
 * the iOS call screen but tinted ink/cinnabar to match the brand.
 */
function PhoneCallSurface({
  chat,
  customer,
  phase: _phase,
  isReplyTurn,
  showTranslation,
  onReplay,
  scrollRef,
}: {
  chat: ChatEntry[];
  customer: Customer;
  phase: Phase;
  isReplyTurn: boolean;
  showTranslation: boolean;
  onReplay: (text: string) => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}) {
  // Call timer — starts at 0 when the call screen mounts and ticks
  // upward. Resets when the customer changes (effectively new call).
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    setSeconds(0);
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [customer.id]);
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  // Latest customer line — that's the "currently being said" subtitle.
  const lastCustomer = [...chat].reverse().find((e) => e.from === "customer");
  // Is the customer speaking RIGHT NOW (in the last 2s)?
  // We approximate via "isReplyTurn === false" — meaning we're still in
  // a customer-speak turn — and the chat has a customer entry.
  const speaking = !isReplyTurn && !!lastCustomer;

  return (
    <div
      ref={scrollRef as React.RefObject<HTMLDivElement>}
      className="relative rounded-3xl overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, #1a1f3a 0%, #0e1228 60%, #060818 100%)",
        boxShadow:
          "0 18px 36px -12px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.06)",
        minHeight: 380,
      }}
    >
      {/* Soft cinnabar halo behind avatar */}
      <div
        aria-hidden
        className="absolute top-16 left-1/2 -translate-x-1/2 rounded-full pointer-events-none"
        style={{
          width: 320,
          height: 320,
          background:
            "radial-gradient(circle, rgba(200,54,45,0.18) 0%, transparent 60%)",
          filter: "blur(8px)",
        }}
      />

      {/* Top — "On call" + timer */}
      <div className="relative pt-5 text-center">
        <div
          className="text-[10px] uppercase tracking-[0.42em] font-extrabold"
          style={{ color: "rgba(245,239,222,0.45)" }}
        >
          ● On call
        </div>
        <div
          className="font-mono tabular-nums text-sm mt-1"
          style={{ color: "rgba(245,239,222,0.65)" }}
        >
          {mm}:{ss}
        </div>
      </div>

      {/* Avatar with pulse rings */}
      <div className="relative grid place-items-center mt-7">
        {speaking && (
          <>
            <span
              aria-hidden
              className="absolute rounded-full"
              style={{
                width: 168,
                height: 168,
                border: "2px solid rgba(245,239,222,0.18)",
                animation: "phoneRing 1.8s ease-out infinite",
              }}
            />
            <span
              aria-hidden
              className="absolute rounded-full"
              style={{
                width: 168,
                height: 168,
                border: "2px solid rgba(245,239,222,0.10)",
                animation: "phoneRing 1.8s ease-out infinite 0.6s",
              }}
            />
          </>
        )}
        <div
          className="relative grid place-items-center rounded-full overflow-hidden"
          style={{
            width: 120,
            height: 120,
            background: "rgba(255,255,255,0.06)",
            border: "1.5px solid rgba(255,255,255,0.18)",
            boxShadow: "0 8px 22px -6px rgba(0,0,0,0.65)",
          }}
        >
          <CustomerAvatar customer={customer} size={108} />
        </div>
      </div>

      {/* Name */}
      <div className="relative text-center mt-4 px-4">
        <div
          className="font-hanzi text-2xl font-extrabold tracking-tight"
          style={{ color: "#f5efde" }}
        >
          {customer.name}
        </div>
      </div>

      {/* Caption — latest customer line. Tap to replay. */}
      <div className="relative px-5 pb-6 mt-5">
        {lastCustomer && lastCustomer.from === "customer" && (
          <button
            type="button"
            onClick={() => onReplay(lastCustomer.text)}
            className="press w-full text-center rounded-2xl px-4 py-3"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.10)",
              backdropFilter: "blur(4px)",
            }}
          >
            <div
              className="font-hanzi text-lg leading-snug"
              style={{ color: "#f5efde", fontWeight: 600 }}
            >
              {lastCustomer.text}
            </div>
            {lastCustomer.pinyin && (
              <div
                className="text-[12px] tabular-nums mt-1"
                style={{ color: "rgba(245,239,222,0.5)" }}
              >
                {lastCustomer.pinyin}
              </div>
            )}
            {showTranslation && lastCustomer.text && (
              <div
                className="text-[11px] italic mt-1"
                style={{ color: "rgba(245,239,222,0.45)" }}
              >
                {/* English shown if available on the original turn — we
                    only have text here so omit for simplicity. */}
              </div>
            )}
            <div
              className="text-[9px] uppercase tracking-[0.32em] font-extrabold mt-2"
              style={{ color: "rgba(245,239,222,0.35)" }}
            >
              ↻ Tap to replay
            </div>
          </button>
        )}
        {!lastCustomer && (
          <div
            className="text-center text-[12px]"
            style={{ color: "rgba(245,239,222,0.5)" }}
          >
            Connecting…
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes phoneRing {
          0%   { transform: scale(1);   opacity: 0.6; }
          100% { transform: scale(1.6); opacity: 0;   }
        }
      `}</style>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// TextThreadSurface — when channel = "text" or "voice-msg"
// ═══════════════════════════════════════════════════════════════════

/**
 * iMessage-style thread on a heavy ink device frame. Customer bubbles
 * sit left in cream-on-ink, your bubbles sit right in cinnabar.
 * Voice-msg customers get a voice-bubble (play button + bars).
 *
 * The dark wrapping frame is what gives the "phone screen" weight —
 * the cream bubbles inside read as the actual messages.
 */
function TextThreadSurface({
  chat,
  customer,
  channel,
  showTranslation,
  onReplay,
  scrollRef,
}: {
  chat: ChatEntry[];
  customer: Customer;
  channel: "text" | "voice-msg" | "phone";
  showTranslation: boolean;
  onReplay: (text: string) => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}) {
  // "Today" header sticker at top — iOS messages signature.
  const today = "Today";
  return (
    <div
      className="relative rounded-3xl overflow-hidden"
      style={{
        background: "linear-gradient(180deg, #1a1f3a 0%, #0e1228 100%)",
        boxShadow:
          "0 18px 36px -12px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div
        ref={scrollRef}
        className="relative px-3 sm:px-4 pt-3 pb-4 overflow-y-auto"
        style={{ minHeight: 320, maxHeight: 440 }}
      >
        {/* Today eyebrow */}
        <div className="text-center mb-3">
          <span
            className="inline-block text-[10px] uppercase tracking-[0.32em] font-extrabold px-2.5 py-0.5 rounded-full"
            style={{
              background: "rgba(255,255,255,0.08)",
              color: "rgba(245,239,222,0.55)",
            }}
          >
            {today}
          </span>
        </div>

        <div className="space-y-2">
          {chat.map((entry, i) => {
            if (entry.from === "system") {
              return (
                <div
                  key={i}
                  className="text-center text-[10px] uppercase tracking-[0.32em] font-bold py-1"
                  style={{ color: "rgba(245,239,222,0.4)" }}
                >
                  {entry.text}
                </div>
              );
            }
            if (entry.from === "customer") {
              const isVoice = channel === "voice-msg" || entry.voice;
              return (
                <div key={i} className="flex items-end gap-2">
                  <CustomerAvatar customer={customer} size={28} />
                  <button
                    type="button"
                    onClick={() => onReplay(entry.text)}
                    className="press text-left rounded-3xl rounded-bl-md px-3.5 py-2.5 max-w-[78%]"
                    style={{
                      background: "rgba(245,239,222,0.94)",
                      color: "var(--foreground)",
                      boxShadow:
                        "0 2px 6px -2px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.6)",
                    }}
                  >
                    {isVoice ? (
                      <VoiceBubbleContent
                        text={entry.text}
                        pinyin={entry.pinyin}
                        showTranslation={showTranslation}
                      />
                    ) : (
                      <TextBubbleContent
                        text={entry.text}
                        pinyin={entry.pinyin}
                        showTranslation={showTranslation}
                      />
                    )}
                  </button>
                </div>
              );
            }
            // You
            return (
              <div key={i} className="flex justify-end">
                <div
                  className="text-left rounded-3xl rounded-br-md px-3.5 py-2.5 max-w-[78%]"
                  style={{
                    background: "var(--cinnabar)",
                    color: "white",
                    boxShadow:
                      "0 3px 8px -2px rgba(200,54,45,0.5), inset 0 1px 0 rgba(255,255,255,0.18)",
                  }}
                >
                  <div className="font-hanzi text-[15px] leading-snug" style={{ fontWeight: 600 }}>
                    {entry.text}
                  </div>
                  {entry.pinyin && (
                    <div
                      className="text-[11px] tabular-nums mt-0.5"
                      style={{ color: "rgba(255,255,255,0.7)" }}
                    >
                      {entry.pinyin}
                    </div>
                  )}
                  {entry.correct === false && entry.feedback && showTranslation && (
                    <div
                      className="text-[11px] italic mt-1"
                      style={{ color: "rgba(255,255,255,0.85)" }}
                    >
                      {entry.feedback}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Standard text-message bubble content. */
function TextBubbleContent({
  text,
  pinyin,
  showTranslation: _showTranslation,
}: {
  text: string;
  pinyin?: string;
  showTranslation: boolean;
}) {
  return (
    <>
      <div className="font-hanzi text-[15px] leading-snug" style={{ fontWeight: 600 }}>
        {text}
      </div>
      {pinyin && (
        <div className="text-[11px] tabular-nums text-foreground/55 mt-0.5">
          {pinyin}
        </div>
      )}
    </>
  );
}

/** Voice-message bubble content — looks like a WeChat voice msg. */
function VoiceBubbleContent({
  text,
  pinyin,
  showTranslation: _showTranslation,
}: {
  text: string;
  pinyin?: string;
  showTranslation: boolean;
}) {
  // Fake duration based on char count
  const dur = Math.max(2, Math.min(15, Math.ceil(text.length * 0.35)));
  return (
    <div className="flex items-center gap-2.5">
      {/* Play indicator */}
      <span
        className="grid place-items-center rounded-full shrink-0"
        style={{
          width: 28,
          height: 28,
          background: "var(--cinnabar)",
          color: "white",
          fontSize: 12,
        }}
        aria-hidden
      >
        ▶
      </span>
      {/* Waveform bars */}
      <span aria-hidden className="flex items-center gap-0.5">
        {[8, 14, 10, 18, 12, 16, 9, 13, 11, 15, 8].map((h, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              width: 2,
              height: h,
              background: "var(--foreground)",
              opacity: 0.55,
              borderRadius: 1,
            }}
          />
        ))}
      </span>
      <span className="text-[11px] tabular-nums font-bold text-foreground/65 ml-1">
        {dur}″
      </span>
    </div>
  );
}

// ============ Voice panel ============

function VoicePanel({
  speech,
  voiceMatch,
  choices,
  onConfirm,
}: {
  speech: ReturnType<typeof useSpeechRecognition>;
  voiceMatch: { idx: number; score: number } | null;
  choices: Choice[];
  onConfirm: () => void;
}) {
  if (!speech.supported) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        🎤 你这个浏览器不支持中文语音识别。用 Chrome / Edge / Safari 试试，或者直接点下面的选项。
      </div>
    );
  }

  const matched =
    voiceMatch && voiceMatch.score >= 0.4
      ? choices[voiceMatch.idx]
      : null;

  return (
    <div className="rounded-2xl border-2 border-border bg-background p-4 sm:p-5">
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onMouseDown={speech.start}
          onMouseUp={speech.stop}
          onTouchStart={(e) => {
            e.preventDefault();
            speech.start();
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            speech.stop();
          }}
          aria-label={speech.listening ? "停止录音" : "按住说话"}
          className={`relative grid place-items-center w-14 h-14 sm:w-16 sm:h-16 rounded-full shrink-0 transition-all select-none ${
            speech.listening
              ? "bg-cinnabar text-white scale-105"
              : "bg-foreground text-background hover:scale-105"
          }`}
          style={{
            boxShadow: speech.listening
              ? "0 0 0 8px rgba(199, 76, 60, 0.18), 0 4px 12px -4px rgba(0,0,0,0.3)"
              : "0 6px 12px -4px var(--border)",
          }}
        >
          <span className="text-2xl">{speech.listening ? "●" : "🎤"}</span>
          {speech.listening && (
            <span
              aria-hidden
              className="absolute inset-0 rounded-full animate-ping"
              style={{ background: "var(--cinnabar)", opacity: 0.3 }}
            />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1">
            {speech.listening ? "正在听 · listening" : "按住说话 · hold to speak"}
          </div>
          <div className="min-h-[24px]">
            {speech.transcript ? (
              <div className="font-hanzi text-base sm:text-lg leading-tight" style={{ fontWeight: 500 }}>
                {speech.transcript}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground italic">
                {speech.listening ? "..." : "用中文回复顾客"}
              </div>
            )}
          </div>
          {speech.error && (
            <div className="text-[11px] text-cinnabar-deep mt-1">
              {speech.error === "not-allowed"
                ? "请允许使用麦克风。"
                : `识别出问题：${speech.error}`}
            </div>
          )}
        </div>

        {matched && !speech.listening && (
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center justify-center h-10 px-4 rounded-full bg-jade text-white text-xs font-extrabold whitespace-nowrap shrink-0 hover:brightness-110 transition-all"
          >
            说这个 →
          </button>
        )}
      </div>

      {voiceMatch !== null && !speech.listening && voiceMatch.score < 0.4 && speech.transcript && (
        <div className="mt-3 text-[11px] text-muted-foreground italic">
          没听清。再按一次试试，或者直接点下面的选项。
        </div>
      )}
    </div>
  );
}

// ============ Subcomponents ============

function ChannelChip({ channel }: { channel: Customer["channel"] }) {
  const map = {
    phone: { label: "电话", color: "text-cinnabar-deep bg-cinnabar-soft/50" },
    text: { label: "消息", color: "text-sky-deep bg-sky-soft/50" },
    "voice-msg": { label: "语音", color: "text-plum bg-plum-soft/50" },
  } as const;
  const m = map[channel];
  return (
    <span
      className={`text-[9px] uppercase tracking-[0.18em] font-bold px-1.5 py-0.5 rounded-full ${m.color}`}
    >
      {m.label}
    </span>
  );
}

function CustomerAvatar({
  customer,
  size = 40,
}: {
  customer: Customer;
  size?: number;
}) {
  return (
    <div
      className="grid place-items-center rounded-full font-hanzi shrink-0"
      style={{
        width: size,
        height: size,
        background: `hsl(${customer.avatarHue} 60% 82%)`,
        color: `hsl(${customer.avatarHue} 45% 28%)`,
        fontSize: size * 0.46,
        fontWeight: 700,
      }}
    >
      {customer.avatarChar}
    </div>
  );
}

function CustomerBubble({
  entry,
  customer,
  showTranslation,
  onReplay,
}: {
  entry: Extract<ChatEntry, { from: "customer" }>;
  customer: Customer;
  showTranslation: boolean;
  onReplay: () => void;
}) {
  return (
    <div className="flex items-start gap-2">
      <CustomerAvatar customer={customer} size={32} />
      <div className="min-w-0 flex-1 max-w-[85%]">
        <div className="rounded-2xl rounded-tl-md bg-background border border-border px-3.5 py-2.5">
          <div className="flex items-center gap-2 mb-1">
            {entry.voice && (
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground font-bold"
                title="Replay voice"
              >
                <span className="text-base leading-none">▶</span>
                Voice
              </button>
            )}
          </div>
          <div className="font-hanzi text-base sm:text-lg leading-snug" style={{ fontWeight: 500 }}>
            {entry.text}
          </div>
          {entry.pinyin && (
            <div className="text-[11px] text-muted-foreground tracking-wide mt-1">
              {entry.pinyin}
            </div>
          )}
          {showTranslation && (
            <CustomerEnglish text={entry.text} customer={customer} />
          )}
        </div>
      </div>
    </div>
  );
}

function CustomerEnglish({ text, customer }: { text: string; customer: Customer }) {
  // Find the matching turn to get the English translation
  const t = customer.turns.find(
    (t) =>
      (t.kind === "customer-text" || t.kind === "customer-voice") &&
      t.text === text,
  );
  if (!t || (t.kind !== "customer-text" && t.kind !== "customer-voice") || !t.en) return null;
  return (
    <div className="text-[11px] text-muted-foreground italic mt-1.5 border-l-2 border-muted pl-2">
      {t.en}
    </div>
  );
}

function YouBubble({
  entry,
  showTranslation,
}: {
  entry: Extract<ChatEntry, { from: "you" }>;
  showTranslation: boolean;
}) {
  return (
    <div className="flex items-start gap-2 justify-end">
      <div className="min-w-0 max-w-[85%]">
        <div
          className={`rounded-2xl rounded-tr-md px-3.5 py-2.5 ${
            entry.correct
              ? "bg-jade-soft/60 border border-jade/30"
              : "bg-cinnabar-soft/40 border border-cinnabar/30"
          }`}
        >
          <div className="font-hanzi text-base sm:text-lg leading-snug" style={{ fontWeight: 500 }}>
            {entry.text}
          </div>
          {entry.pinyin && (
            <div className="text-[11px] text-muted-foreground tracking-wide mt-1">
              {entry.pinyin}
            </div>
          )}
          {entry.feedback && (
            <div
              className={`text-[11px] mt-2 italic ${
                entry.correct ? "text-jade-deep" : "text-cinnabar-deep"
              }`}
            >
              {entry.correct ? "✓ " : "✕ "}
              {entry.feedback}
            </div>
          )}
        </div>
      </div>
      <div
        className="grid place-items-center w-8 h-8 rounded-full bg-foreground text-background font-hanzi text-sm shrink-0"
        style={{ fontWeight: 700 }}
      >
        你
      </div>
    </div>
  );
}

function IntroCard({
  shop,
  customer,
  customerNum,
  total,
  visits,
  onStart,
}: {
  shop: Shop;
  customer: Customer;
  customerNum: number;
  total: number;
  visits: number;
  onStart: () => void;
}) {
  const isRegular = visits >= 2;
  const isReturning = visits === 1;
  // PHONE channel customers get a full incoming-call screen, per
  // user "点进去后王先生电话打过来，这里要做出真正的来电感".
  // ALL channels use the same standard IntroCard. The special
  // IncomingCallScreen (dark gradient with pulsing rings) is RETIRED —
  // user reported its "接听" button still wasn't responding after
  // multiple rewrites. The standard intro pattern below has worked
  // for text + voice-msg customers all along, so we're using it for
  // phone too. The "phone" identity comes from the ChannelChip
  // ("电话") and the customer.intro text ("📞 电话来了…"). Less code,
  // one proven button.
  const isPhone = customer.channel === "phone";
  return (
    <div className="rounded-3xl bg-surface p-6 sm:p-8 text-center" style={{ border: "1px solid var(--border)" }}>
      <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-3">
        {shop.name} · 顾客 {customerNum} / {total}
      </div>
      <div className="inline-flex mb-4 relative">
        <CustomerAvatar customer={customer} size={72} />
        {(isRegular || isReturning) && (
          <span
            className={`absolute -bottom-1 -right-1 grid place-items-center min-w-7 h-7 px-2 rounded-full text-[10px] font-extrabold border-2 border-surface uppercase tracking-[0.15em] ${
              isRegular
                ? "bg-cinnabar text-white"
                : "bg-sky text-white"
            }`}
            title={isRegular ? `${visits} 次光顾的老熟客` : "再次光顾"}
          >
            {isRegular ? `${visits}×` : "回头"}
          </span>
        )}
      </div>
      <div className="flex items-center justify-center gap-2 mb-2 flex-wrap">
        <h2 className="text-2xl font-extrabold tracking-tight">
          {customer.name}
        </h2>
        <ChannelChip channel={customer.channel} />
      </div>
      <p className="text-sm text-foreground/80 mb-6 max-w-md mx-auto leading-relaxed">
        {customer.intro}
      </p>
      <button
        type="button"
        onClick={onStart}
        className="press inline-flex items-center justify-center h-12 px-8 rounded-full text-white text-sm font-extrabold tracking-tight"
        style={{
          // Phone calls use jade (green = "answer"), other channels use cinnabar.
          background: isPhone ? "var(--jade)" : "var(--cinnabar)",
          boxShadow: isPhone ? "0 5px 0 var(--jade-deep)" : "0 5px 0 var(--cinnabar-deep)",
        }}
      >
        {isPhone ? "📞 接听 →" : "接待 →"}
      </button>
    </div>
  );
}

/**
 * Full incoming-call screen for phone-channel customers. Mimics iOS's
 * call screen — pulsing avatar at top, name + subtitle in middle, big
 * green Answer button at the bottom. User: "点进去后王先生电话打过来，
 * 这里要做出真正的来电感".
 */
function IncomingCallScreen({
  shop,
  customer,
  customerNum,
  total,
  isRegular,
  isReturning,
  visits,
  onAnswer,
}: {
  shop: Shop;
  customer: Customer;
  customerNum: number;
  total: number;
  isRegular: boolean;
  isReturning: boolean;
  visits: number;
  onAnswer: () => void;
}) {
  return (
    <div
      // User: "点击接电话还是不行". Root cause: minHeight 480 + py-12
      // pushed the small round Answer button below the fold on most
      // phones, and the icon-only target didn't read as a button. Now:
      // shrink the whole card so EVERYTHING fits above the fold, swap
      // the icon for a wide labelled pill ("接听 →") so it's the
      // obvious thing to tap.
      className="relative rounded-3xl overflow-hidden text-white text-center py-7 px-6"
      style={{
        background:
          "linear-gradient(180deg, #1b2240 0%, #0d1124 60%, #2a1830 100%)",
        boxShadow: "0 18px 44px -16px rgba(13,17,36,0.6)",
      }}
    >
      <div className="text-[10px] uppercase tracking-[0.32em] text-white/55 font-extrabold mb-1">
        Incoming call
      </div>
      <div className="text-[11px] text-white/40 mb-4">
        {shop.name} · 顾客 {customerNum} / {total}
      </div>

      {/* Pulsing avatar — concentric rings ripple outward */}
      <div className="relative mx-auto mb-4" style={{ width: 110, height: 110 }}>
        <span
          aria-hidden
          className="absolute inset-0 rounded-full"
          style={{
            background: "var(--jade)",
            opacity: 0.22,
            animation: "ring-pulse 1.6s ease-out infinite",
          }}
        />
        <span
          aria-hidden
          className="absolute inset-0 rounded-full"
          style={{
            background: "var(--jade)",
            opacity: 0.18,
            animation: "ring-pulse 1.6s ease-out 0.6s infinite",
          }}
        />
        <div className="absolute inset-3 rounded-full overflow-hidden grid place-items-center" style={{ background: "var(--jade-deep)" }}>
          <CustomerAvatar customer={customer} size={84} />
        </div>
        {(isRegular || isReturning) && (
          <span
            className={`absolute -bottom-1 -right-1 grid place-items-center min-w-8 h-8 px-2 rounded-full text-[10px] font-extrabold uppercase tracking-[0.15em] ${
              isRegular ? "bg-cinnabar text-white" : "bg-sky text-white"
            }`}
            title={isRegular ? `${visits}× 老熟客` : "再次光顾"}
          >
            {isRegular ? `${visits}×` : "回头"}
          </span>
        )}
      </div>

      <h2
        className="text-2xl font-extrabold tracking-tight mb-1"
        style={{ letterSpacing: "-0.02em" }}
      >
        {customer.name}
      </h2>
      <div className="text-sm text-white/65 mb-2">📞 来电中…</div>
      <div className="text-[11px] text-white/40 mb-6 max-w-xs mx-auto leading-relaxed">
        {customer.intro}
      </div>

      {/* Answer — DEAD-SIMPLE button. User reported "点接听根本不响应".
          Earlier version had `className="press"` (with :active transform),
          a transform-scale infinite animation, and a 6px boxShadow ring
          all stacked together. On iOS Safari the combination of running
          transform animation + active-state transform + multi-layer
          boxShadow could break tap registration. Stripped EVERYTHING
          back to: plain button, single colour bg, single offset shadow,
          onClick. If this doesn't work the bug is somewhere upstream. */}
      <button
        type="button"
        onClick={onAnswer}
        aria-label="Answer"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          width: "100%",
          maxWidth: 280,
          height: 56,
          margin: "0 auto",
          borderRadius: 999,
          background: "var(--jade)",
          color: "#fff",
          fontSize: 16,
          fontWeight: 800,
          letterSpacing: "-0.01em",
          boxShadow: "0 6px 0 var(--jade-deep)",
          border: 0,
          cursor: "pointer",
          // touchAction: manipulation lets iOS skip the 300ms tap
          // delay AND won't suppress click on transform-animated elements
          touchAction: "manipulation",
          WebkitTapHighlightColor: "rgba(0,0,0,0.1)",
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="white" aria-hidden>
          <path d="M20.49 14.62l-3.06-.35c-.74-.08-1.46.18-1.98.7l-2.2 2.2a16.93 16.93 0 0 1-7.42-7.43l2.21-2.21c.52-.52.78-1.24.7-1.97l-.36-3.05a1.51 1.51 0 0 0-1.5-1.34h-2.1A1.5 1.5 0 0 0 3.3 2.7C3.3 13.34 10.66 20.7 21.3 20.7a1.5 1.5 0 0 0 1.5-1.5v-2.08c0-.78-.58-1.43-1.32-1.5z" />
        </svg>
        接听 →
      </button>

      <style jsx>{`
        @keyframes ring-pulse {
          0%   { transform: scale(0.85); opacity: 0.5; }
          100% { transform: scale(1.4);  opacity: 0; }
        }
        @keyframes answer-pulse {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.06); }
        }
      `}</style>
    </div>
  );
}

function CustomerDone({
  customer,
  stars,
  correct,
  total,
  isLast,
  onNext,
}: {
  customer: Customer;
  stars: number;
  correct: number;
  total: number;
  isLast: boolean;
  onNext: () => void;
}) {
  return (
    <div className="rounded-3xl border border-border bg-surface p-6 sm:p-8 text-center fade-up">
      <div className="text-[11px] uppercase tracking-[0.22em] text-jade-deep font-bold mb-2">
        Served · 服务完成
      </div>
      <div className="inline-flex mb-3">
        <CustomerAvatar customer={customer} size={64} />
      </div>
      <h2 className="text-xl font-extrabold tracking-tight mb-2">
        {customer.name} 走了
      </h2>
      <div className="text-3xl mb-2 tracking-wide">
        {"★".repeat(stars)}
        <span className="opacity-25">{"★".repeat(3 - stars)}</span>
      </div>
      <div className="text-sm text-muted-foreground mb-6 tabular-nums">
        {correct} / {total} 个回合答得到位
      </div>
      <button
        type="button"
        onClick={onNext}
        className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-foreground text-background text-sm font-bold hover:brightness-110 active:scale-[0.97] transition-all"
      >
        {isLast ? "结算今日 →" : "下一位顾客 →"}
      </button>
    </div>
  );
}

function ShiftDone({
  shop,
  perCustomerCorrect,
  onReplay,
}: {
  shop: Shop;
  perCustomerCorrect: number[];
  onReplay: () => void;
}) {
  const totalReplies = shop.customers.reduce(
    (n, c) => n + c.turns.filter((t) => t.kind === "reply").length,
    0,
  );
  const totalCorrect = perCustomerCorrect.reduce((a, b) => a + b, 0);
  // Tips: each correct reply earns its customer's difficulty value
  const tips = shop.customers.reduce((sum, c, i) => {
    const replies = c.turns.filter((t) => t.kind === "reply").length;
    const correct = perCustomerCorrect[i] ?? 0;
    return sum + correct * c.difficulty * 2;
  }, 0);
  const pct = totalReplies === 0 ? 0 : Math.round((totalCorrect / totalReplies) * 100);
  return (
    <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10 text-center fade-up">
      <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
        Shift complete · 收摊
      </div>
      <div
        className="font-hanzi text-[88px] sm:text-[120px] leading-none text-cinnabar-deep mb-3"
        style={{ fontWeight: 600 }}
      >
        关
      </div>
      <h2 className="text-3xl sm:text-[36px] font-extrabold tracking-tight mb-1">
        {shop.name} · 打烊了
      </h2>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
        老王明天回来。给你留了张字条。
      </p>

      <div className="grid grid-cols-3 gap-3 max-w-md mx-auto mb-6">
        <Stat label="Accuracy" value={`${pct}%`} sub={`${totalCorrect}/${totalReplies}`} />
        <Stat label="Tips" value={`¥${tips}`} sub="今日小费" />
        <Stat
          label="Stars"
          value={String(
            perCustomerCorrect.reduce((s, n, i) => {
              const r = shop.customers[i].turns.filter((t) => t.kind === "reply").length;
              return s + Math.round((n / r) * 3);
            }, 0),
          )}
          sub={`/${shop.customers.length * 3}`}
        />
      </div>

      <div className="rounded-2xl bg-muted/30 border border-border px-4 py-3 mb-6 text-sm italic text-foreground/80 max-w-md mx-auto">
        墨墨：「老王说——明天还有班，难一点的客户在等你。」
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/today"
          className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-background border-2 border-border text-sm font-bold hover:border-foreground/30 transition-colors"
        >
          回 Today
        </Link>
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-foreground text-background text-sm font-bold hover:brightness-110 active:scale-[0.97] transition-all"
        >
          再来一班 →
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-border bg-background px-3 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">
        {label}
      </div>
      <div className="text-xl font-extrabold tabular-nums leading-none">
        {value}
      </div>
      {sub && <div className="text-[10px] text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}
