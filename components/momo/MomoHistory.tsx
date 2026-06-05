"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useMomoThread, type Turn } from "@/lib/momo-store";

/**
 * History tab — Typeless-style log of every past turn with Mò Mò.
 *
 * - User bubbles right-aligned, ink-tone bg.
 * - Mò Mò bubbles left-aligned, paper bg, with optional pinyin/en.
 * - Long messages (>2 lines or >120 chars) truncate with "Show more"
 *   per user spec: "如果内容太长，一行放不下，就把它折叠起来，用户
 *   想看全部内容时再点击展开".
 * - "Clear" button at the top deletes the whole thread (cloud sync
 *   still keeps a copy if signed in — this is just local).
 */

const CLAMP_CHARS = 120;

export default function MomoHistory() {
  const { thread, clearThread } = useMomoThread();
  // Two-step delete: first tap opens a modal, second tap on the
  // confirmation button inside actually wipes. User feedback: "Clear
  // history 功能你也得加个双重保障，不然太危险了". The browser's
  // native `confirm()` was too easy to mis-tap.
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (thread.length === 0) {
    return (
      <div
        className="rounded-3xl bg-surface p-8 text-center"
        style={{ border: "1px solid var(--border)" }}
      >
        <h2 className="text-xl font-extrabold tracking-tight mb-1">
          No conversations yet.
        </h2>
        <p className="text-sm text-muted-foreground">
          Go to <span className="font-bold">Live</span> and say hi to Mò Mò.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header row — turn count + clear */}
      <div className="flex items-baseline justify-between gap-4 mb-4 px-1">
        <span className="text-xs text-muted-foreground tabular-nums">
          {thread.length} message{thread.length === 1 ? "" : "s"}
        </span>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="text-xs text-muted-foreground hover:text-cinnabar-deep font-semibold underline underline-offset-2"
        >
          Clear
        </button>
      </div>

      <ul className="space-y-3">
        {thread.map((t, i) => (
          <li key={`${t.ts}-${i}`} className={t.role === "user" ? "flex justify-end" : ""}>
            <Bubble turn={t} />
          </li>
        ))}
      </ul>

      {confirmOpen && (
        <ConfirmClearModal
          count={thread.length}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            clearThread();
            setConfirmOpen(false);
          }}
        />
      )}
    </div>
  );
}

/**
 * Two-step delete modal. Step 1: scary copy + "Delete forever" red
 * button. Step 2: user must TAP the red button (the dim background
 * cancels). No browser confirm(), no muscle-memory accidents.
 */
function ConfirmClearModal({
  count,
  onCancel,
  onConfirm,
}: {
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100vw",
        height: "100lvh",
        minHeight: "100dvh",
        zIndex: 9999,
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "rgba(15,18,28,0.72)",
        animation: "fade-in 180ms ease-out",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="rounded-3xl bg-surface p-6 max-w-sm w-full pop"
        style={{
          boxShadow: "0 24px 60px -20px rgba(15,18,28,0.5)",
          border: "1px solid var(--border)",
        }}
      >
        <div
          aria-hidden
          className="font-hanzi text-5xl text-center mb-3"
          style={{ fontWeight: 500, color: "var(--cinnabar-deep)" }}
        >
          删
        </div>
        <h3 className="text-xl font-extrabold tracking-tight text-center mb-1">
          Delete the whole conversation?
        </h3>
        <p className="text-sm text-muted-foreground text-center leading-relaxed mb-5">
          {count} {count === 1 ? "message" : "messages"} will be wiped from this
          device. This can&apos;t be undone.
        </p>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onCancel}
            className="press w-full h-12 rounded-full text-white text-sm font-extrabold"
            style={{
              background: "var(--jade)",
              boxShadow: "0 4px 0 var(--jade-deep)",
            }}
          >
            Keep conversation
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="w-full h-11 rounded-full text-sm font-bold text-cinnabar-deep hover:bg-cinnabar-soft/40 transition-colors"
          >
            Delete forever
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Bubble({ turn }: { turn: Turn }) {
  const [expanded, setExpanded] = useState(false);
  const isUser = turn.role === "user";

  // Collapse long messages. Click to expand. Once expanded, click again
  // to collapse — useful for re-scanning a long log.
  const longText = turn.content.length > CLAMP_CHARS;
  const shown =
    longText && !expanded ? turn.content.slice(0, CLAMP_CHARS) + "…" : turn.content;

  const bubbleStyle: React.CSSProperties = isUser
    ? {
        background: "var(--foreground)",
        color: "var(--background)",
        borderTopRightRadius: 6,
      }
    : {
        background: "var(--surface)",
        color: "var(--foreground)",
        border: "1px solid var(--border)",
        borderTopLeftRadius: 6,
      };

  return (
    <button
      type="button"
      onClick={() => longText && setExpanded((e) => !e)}
      className="text-left max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3"
      style={{
        ...bubbleStyle,
        cursor: longText ? "pointer" : "default",
      }}
      aria-expanded={longText ? expanded : undefined}
    >
      <div
        className={isUser ? "" : "font-hanzi text-base leading-relaxed"}
        style={isUser ? { fontSize: 14, lineHeight: 1.45 } : { fontWeight: 500 }}
      >
        {shown}
      </div>

      {!isUser && (turn.pinyin || turn.en) && (
        <div className="mt-1.5 space-y-0.5">
          {turn.pinyin && (
            <div className="text-[11px] text-muted-foreground leading-snug">
              {turn.pinyin}
            </div>
          )}
          {turn.en && (
            <div className="text-[11px] text-muted-foreground italic leading-snug">
              {turn.en}
            </div>
          )}
        </div>
      )}

      {longText && (
        <div
          className="mt-2 text-[10px] uppercase tracking-[0.18em] font-bold opacity-70"
          style={{ color: isUser ? "rgba(255,255,255,0.7)" : "var(--muted-foreground)" }}
        >
          {expanded ? "Tap to collapse" : "Tap to expand"}
        </div>
      )}
    </button>
  );
}
