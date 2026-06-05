"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { hapticTap, hapticError } from "@/lib/haptic";

/**
 * Kahoot-style "join a room" modal.
 *
 * Past version was a single `<input type="text">` with letter-spacing
 * tricks. User feedback: "房间号这些手机兼容性你还是得做好，不然
 * 现在很突兀". Replaced with:
 *
 *   • 6 individual digit tiles — each is its own bordered box, fills
 *     as you type. Big touch targets, looks like a Kahoot game PIN.
 *   • A single hidden <input> behind the tiles soaks up the actual
 *     keystrokes — that gives us a numeric keypad on iOS, paste
 *     support, AND one-time-code autofill from SMS without
 *     juggling 6 refs.
 *   • Visual-viewport keyboard tracking pushes the modal up when iOS
 *     keyboard opens, so the PIN tiles are NEVER covered.
 *   • Big jade "Join" button only lights up at 6 digits — clear
 *     completion state.
 *   • Auto-submit at 6 digits AND form-submit on enter both work.
 */
export default function JoinRoomModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kbHeight, setKbHeight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus a tick later — iOS sometimes ignores immediate focus
    // when triggered from a tap that's still propagating.
    const focusT = setTimeout(() => inputRef.current?.focus(), 80);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      clearTimeout(focusT);
    };
  }, [onClose]);

  // Track keyboard height via visualViewport so the modal lifts above it.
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

  const submit = async (raw: string) => {
    const v = raw.replace(/\s/g, "");
    if (!/^[0-9]{6}$/.test(v)) {
      setError("Need 6 digits");
      hapticError();
      return;
    }
    setJoining(true);
    setError(null);
    hapticTap();
    try {
      const res = await fetch(`/api/rooms/${v}`, { cache: "no-store" });
      if (res.status === 404) {
        setError("Room not found");
        hapticError();
        return;
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `HTTP ${res.status}`);
      }
      router.push(`/room/${v}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not join");
      hapticError();
    } finally {
      setJoining(false);
    }
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, "").slice(0, 6);
    setCode(v);
    if (error) setError(null);
    if (v.length === 6) setTimeout(() => submit(v), 150);
  };

  if (!mounted) return null;

  // Render the 6 tiles with the current digit (or empty slot).
  const tiles = Array.from({ length: 6 }, (_, i) => code[i] ?? "");
  const filled = code.length;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Join a room"
      className="fixed inset-0 z-[70] grid items-end sm:items-center justify-center px-4 fade-in"
      style={{
        background: "rgba(15,18,28,0.55)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        paddingBottom: kbHeight > 0 ? kbHeight + 16 : 20,
        paddingTop: 20,
        transition: "padding-bottom 120ms ease-out",
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-surface p-6 pop"
        style={{
          boxShadow:
            "0 24px 60px -20px rgba(15,18,28,0.5), 0 8px 16px -8px rgba(15,18,28,0.3)",
          border: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-1">
          <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-extrabold mb-2">
            Game PIN
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight mb-2">
            Enter the 6-digit code
          </h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(code);
          }}
        >
          {/* Tap-anywhere container — clicking any tile refocuses the
              hidden input. */}
          <div
            className="relative my-5"
            onClick={() => inputRef.current?.focus()}
          >
            {/* 6 digit tiles. The CURRENT tile (where the cursor is)
                shows a thin pulsing caret bar. */}
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {tiles.map((digit, i) => {
                const isCurrent = i === filled;
                return (
                  <div
                    key={i}
                    className="aspect-square grid place-items-center rounded-xl text-2xl sm:text-3xl font-extrabold tabular-nums"
                    style={{
                      background: digit ? "var(--cinnabar-soft)" : "var(--background)",
                      color: digit ? "var(--cinnabar-deep)" : "var(--muted-foreground)",
                      border: `2px solid ${
                        digit
                          ? "var(--cinnabar)"
                          : isCurrent
                            ? "var(--foreground)"
                            : "var(--border)"
                      }`,
                      transition: "background 100ms, border-color 100ms",
                    }}
                  >
                    {digit || (isCurrent ? <Caret /> : "")}
                  </div>
                );
              })}
            </div>

            {/* The actual input is sized to overlay the tiles 1:1 so
                tapping a tile focuses it correctly. fontSize 16px+ so
                iOS doesn't zoom on focus. */}
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              autoComplete="one-time-code"
              autoCorrect="off"
              spellCheck={false}
              maxLength={6}
              value={code}
              onChange={onChange}
              aria-label="6-digit game code"
              className="absolute inset-0 w-full h-full opacity-0 caret-transparent text-base"
              style={{ fontSize: 16 }}
            />
          </div>

          {error && (
            <div className="mb-3 text-xs font-semibold text-cinnabar-deep text-center">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2 mt-2">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onClose();
              }}
              className="press flex-1 h-12 rounded-full bg-background border-2 border-border text-sm font-bold text-foreground/80"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={joining || code.length !== 6}
              className="press flex-[2] h-12 rounded-full text-white text-base font-extrabold tracking-tight disabled:opacity-40"
              style={{
                background: code.length === 6 ? "var(--jade)" : "var(--muted)",
                boxShadow:
                  code.length === 6
                    ? "0 5px 0 var(--jade-deep)"
                    : "0 4px 6px -2px var(--border)",
              }}
            >
              {joining ? "Joining…" : "Join →"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function Caret() {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-block",
        width: 2,
        height: "44%",
        background: "var(--foreground)",
        borderRadius: 2,
        animation: "caret-blink 1s steps(2) infinite",
      }}
    >
      <style jsx>{`
        @keyframes caret-blink {
          0% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </span>
  );
}
