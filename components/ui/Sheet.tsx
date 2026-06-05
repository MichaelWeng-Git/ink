"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * iOS-style bottom sheet modal — slides up from the bottom with a
 * drag-handle bar, drag-to-dismiss, and a tappable backdrop. This is
 * the canonical "native app" modal pattern; centered floating dialogs
 * read as web.
 *
 * Why this matters: User has been polishing for many sessions but said
 * "it still doesn't feel like an app". The single biggest tell is that
 * EVERY modal in iOS / Android lives at the bottom of the screen and
 * responds to a downward drag. We were using centered floating
 * dialogs. Sheet fixes that across the board.
 *
 * Usage:
 *   <Sheet open={open} onClose={() => setOpen(false)}>
 *     <h3>Quit the game?</h3>
 *     ...
 *   </Sheet>
 *
 * Behavior:
 *   - Tap backdrop → close
 *   - Drag handle down past ~60px or fast flick → close
 *   - Esc → close
 *   - Body scroll locked while open
 *   - Honors safe-area-inset-bottom (the home indicator gap)
 */
export default function Sheet({
  open,
  onClose,
  ariaLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  ariaLabel?: string;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  // dragY: how far the user has pulled the sheet DOWN (px, ≥0)
  const [dragY, setDragY] = useState(0);
  // closing: triggers the slide-down animation, then unmounts
  const [closing, setClosing] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef(0);
  const startTimeRef = useRef(0);
  const draggingRef = useRef(false);

  useEffect(() => setMounted(true), []);

  // Reset state when the sheet opens
  useEffect(() => {
    if (open) {
      setClosing(false);
      setDragY(0);
    }
  }, [open]);

  // Body scroll lock + esc-to-close while open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") triggerClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const triggerClose = () => {
    if (closing) return;
    setClosing(true);
    // Wait for the slide-down animation before unmounting
    window.setTimeout(() => {
      onClose();
      setClosing(false);
      setDragY(0);
    }, 220);
  };

  // ── Drag handlers (touch + mouse) ────────────────────────────────
  const onPointerDown = (e: React.PointerEvent) => {
    // Only the drag handle area starts a drag — full-sheet drag would
    // intercept tap targets inside the content.
    draggingRef.current = true;
    startYRef.current = e.clientY;
    startTimeRef.current = performance.now();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dy = Math.max(0, e.clientY - startYRef.current);
    // Light resistance after 60px so an over-pull doesn't feel rubbery-runaway
    const eased = dy < 60 ? dy : 60 + (dy - 60) * 0.65;
    setDragY(eased);
  };
  const onPointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const dy = dragY;
    const dt = performance.now() - startTimeRef.current;
    const velocity = dy / Math.max(1, dt); // px/ms
    // Close if dragged > 100px OR a quick flick
    if (dy > 100 || velocity > 0.6) {
      triggerClose();
    } else {
      setDragY(0);
    }
  };

  if (!open || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={triggerClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        background: closing
          ? "rgba(15,18,28,0)"
          : "rgba(15,18,28,0.55)",
        transition: "background 220ms ease-out",
        // Prevent iOS overscroll bleeding through
        overscrollBehavior: "contain",
      }}
    >
      <div
        ref={sheetRef}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--surface)",
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          padding: "10px 22px 22px",
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)",
          boxShadow: "0 -8px 32px -12px rgba(15,18,28,0.35)",
          transform: closing
            ? "translateY(110%)"
            : `translateY(${dragY}px)`,
          // Spring in when opening; ease out when dragging; ease in when closing
          transition: draggingRef.current
            ? "none"
            : closing
              ? "transform 220ms cubic-bezier(0.4, 0, 1, 1)"
              : "transform 380ms cubic-bezier(0.2, 1.1, 0.3, 1)",
          animation:
            !closing && dragY === 0 ? "sheet-in 380ms cubic-bezier(0.2, 1.1, 0.3, 1)" : undefined,
          maxHeight: "85vh",
          overflowY: "auto",
          touchAction: "pan-y",
        }}
      >
        {/* Drag handle — the iOS-standard 36×5 pill at the top edge.
            Only this area starts a drag so taps inside content are
            unaffected. */}
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{
            display: "grid",
            placeItems: "center",
            paddingTop: 6,
            paddingBottom: 12,
            margin: "-10px -22px 4px",
            cursor: "grab",
            touchAction: "none",
          }}
          aria-hidden
        >
          <div
            style={{
              width: 40,
              height: 5,
              borderRadius: 999,
              background: "color-mix(in srgb, var(--foreground) 18%, transparent)",
            }}
          />
        </div>

        {children}
      </div>

      <style jsx>{`
        @keyframes sheet-in {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
      `}</style>
    </div>,
    document.body,
  );
}
