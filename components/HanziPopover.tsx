"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Volume2 } from "lucide-react";
import { lookup, type DictEntry } from "@/lib/dictionary";
import { rateWord } from "@/lib/progress";
import { speak } from "@/lib/speak";
import { splitPinyin, toneColor } from "@/lib/pinyin";

/**
 * Floating dictionary card. Rendered into a portal so it can escape any
 * parent's overflow:hidden. Auto-positions above/below the trigger based on
 * available space, and dismisses on outside-click or Escape.
 */
export default function HanziPopover({
  hanzi,
  anchor,
  onClose,
}: {
  hanzi: string;
  anchor: DOMRect | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [added, setAdded] = useState(false);
  const [entry, setEntry] = useState<DictEntry | null>(null);

  useEffect(() => {
    setMounted(true);
    setEntry(lookup(hanzi));
  }, [hanzi]);

  // Outside click + Escape + global "dismiss popovers" event (fired when
  // CommandPalette opens) so we never stack visibly behind a bigger modal.
  useEffect(() => {
    if (!mounted) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onDismiss = () => onClose();
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    window.addEventListener("ink:dismiss-popovers", onDismiss);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("ink:dismiss-popovers", onDismiss);
    };
  }, [mounted, onClose]);

  if (!mounted) return null;

  // Position the card so it floats above the tapped character. Falls back
  // to below if there's not enough room above.
  const CARD_W = 280;
  const CARD_H_ESTIMATE = 200;
  const GAP = 10;
  const vw = typeof window !== "undefined" ? window.innerWidth : 390;
  const vh = typeof window !== "undefined" ? window.innerHeight : 844;

  const a = anchor ?? { left: vw / 2, right: vw / 2, top: vh / 2, bottom: vh / 2, width: 0, height: 0 } as DOMRect;
  const showAbove = a.top > CARD_H_ESTIMATE + GAP;
  let left = a.left + a.width / 2 - CARD_W / 2;
  left = Math.max(12, Math.min(vw - CARD_W - 12, left));
  const top = showAbove ? a.top - CARD_H_ESTIMATE - GAP : a.bottom + GAP;

  const addToReview = () => {
    rateWord(hanzi, "again");
    setAdded(true);
    setTimeout(onClose, 600);
  };

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    speak(entry?.hanzi ?? hanzi);
  };

  // Render into the document body so we sit above modals / overflow:hidden
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={`Meaning of ${hanzi}`}
      className="fixed z-[70] card-float-lg rounded-3xl bg-surface border border-border p-4 sm:p-5 fade-in"
      style={{
        left,
        top,
        width: CARD_W,
        maxWidth: "calc(100vw - 24px)",
      }}
    >
      {!entry ? (
        <div>
          <div className="font-hanzi text-4xl mb-1 leading-none" style={{ fontWeight: 600 }}>
            {hanzi}
          </div>
          <div className="text-xs text-muted-foreground italic">
            Not in the curriculum yet.
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-3 mb-3">
            <div className="font-hanzi text-4xl leading-none" style={{ fontWeight: 600 }}>
              {entry.hanzi}
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="text-base font-bold">
                <TonedPinyin pinyin={entry.pinyin} />
              </div>
              <div className="text-sm text-foreground/80 leading-snug">
                {entry.english}
              </div>
            </div>
          </div>

          {entry.matchKind === "contains" && entry.source && (
            <div className="mb-3 text-[11px] text-muted-foreground bg-muted/40 rounded-xl px-2.5 py-2 leading-relaxed">
              Found inside{" "}
              <span className="font-hanzi font-bold text-foreground">
                {entry.source.hanzi}
              </span>
              {" "}
              <span className="italic">({entry.source.english})</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSpeak}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-border text-xs font-bold text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
              aria-label="Listen"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden />
              听
            </button>
            <button
              type="button"
              onClick={addToReview}
              disabled={added}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full bg-foreground text-background text-xs font-extrabold tracking-tight hover:brightness-110 disabled:opacity-60 disabled:cursor-default transition-all"
            >
              {added ? "Saved" : "+ Save"}
            </button>
          </div>
        </>
      )}
    </div>,
    document.body,
  );
}

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="tracking-wide">
      {parts.map((p, i) => (
        <span key={i} style={{ color: toneColor(p.tone) }} className="font-semibold">
          {p.syllable}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
