"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { hapticTap } from "@/lib/haptic";
import Sheet from "@/components/ui/Sheet";

/**
 * Honey "Quit" pill with a built-in two-step confirmation modal.
 * Drops into any game page in place of the generic BackButton.
 *
 * Tap → solid dark backdrop + modal:
 *   • "Keep playing"  (green, primary)
 *   • "Quit"          (red text, secondary)
 *
 * Default keeps-playing-on-tap-elsewhere — accidental dismissal can't
 * lose progress. User feedback: "如果用户取消或者要退出的话，你再
 * 双重确认一下是否退出".
 */
export default function QuitGameButton({
  fallbackHref = "/game",
  className = "",
}: {
  fallbackHref?: string;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const onQuit = () => {
    hapticTap();
    if (typeof window !== "undefined" && window.history.length > 2) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          hapticTap();
          setOpen(true);
        }}
        className={`press inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-white text-sm font-extrabold tracking-tight ${className}`}
        style={{
          background: "var(--cinnabar)",
          boxShadow: "0 4px 0 var(--cinnabar-deep)",
        }}
      >
        Quit
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} ariaLabel="Quit game?">
        <div
          aria-hidden
          className="font-hanzi text-5xl text-center mb-3"
          style={{ fontWeight: 500, color: "var(--cinnabar-deep)" }}
        >
          退
        </div>
        <h3 className="text-xl font-extrabold tracking-tight text-center mb-1">
          Quit the game?
        </h3>
        <p className="text-sm text-muted-foreground text-center leading-relaxed mb-5">
          Your current run will end.
        </p>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="press w-full h-12 rounded-full text-white text-sm font-extrabold"
            style={{
              background: "var(--jade)",
              boxShadow: "0 4px 0 var(--jade-deep)",
            }}
          >
            Keep playing
          </button>
          <button
            type="button"
            onClick={onQuit}
            className="w-full h-11 rounded-full text-sm font-bold text-cinnabar-deep hover:bg-cinnabar-soft/40 transition-colors"
          >
            Quit
          </button>
        </div>
      </Sheet>
    </>
  );
}
