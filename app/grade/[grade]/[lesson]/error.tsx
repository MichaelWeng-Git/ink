"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Lesson-route error boundary. SHOWS THE ERROR MESSAGE BY DEFAULT —
 * no "See the technical message" detail hidden behind a click. We
 * need this to diagnose why some users see "Application error" on
 * /grade/X/Y. The global app/error.tsx hides the message; this
 * route-level boundary surfaces it immediately.
 */
export default function LessonError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[ink/lesson-error]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md px-5 sm:px-6 py-12 text-center fade-up">
      <div
        aria-hidden
        className="font-hanzi text-[120px] leading-none text-cinnabar-deep/40 mb-2"
        style={{ fontFamily: "var(--font-hanzi-script), serif", fontWeight: 400 }}
      >
        漏
      </div>
      <div className="text-[11px] uppercase tracking-[0.32em] text-cinnabar-deep font-bold mb-2">
        Lesson failed to load
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight mb-3">
        That didn&apos;t work.
      </h1>

      {/* Error message ALWAYS visible — diagnostic. */}
      <div className="rounded-2xl border-2 border-cinnabar bg-cinnabar-soft px-3 py-3 text-left text-xs font-mono break-words leading-relaxed mb-5 text-cinnabar-deep">
        <div className="uppercase tracking-[0.2em] font-extrabold text-[10px] mb-1 opacity-70">
          What broke
        </div>
        {error.message || "(no message — empty error)"}
        {error.digest && (
          <div className="mt-1 opacity-70">id: {error.digest}</div>
        )}
        {error.stack && (
          <details className="mt-2">
            <summary className="cursor-pointer text-[10px] uppercase tracking-[0.18em] font-extrabold opacity-70">
              Stack
            </summary>
            <div className="mt-1 text-[10px] opacity-80 whitespace-pre-wrap">
              {error.stack.split("\n").slice(0, 6).join("\n")}
            </div>
          </details>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={reset}
          className="press inline-flex items-center justify-center h-11 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{ background: "var(--cinnabar)", boxShadow: "0 4px 0 var(--cinnabar-deep)" }}
        >
          Try again
        </button>
        <Link
          href="/today"
          className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight"
        >
          ← Back to Today
        </Link>
      </div>
    </div>
  );
}
