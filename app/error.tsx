"use client";

import { useEffect } from "react";
import BackButton from "@/components/ui/BackButton";

/**
 * Global error boundary. Caught by Next.js when any client component throws
 * during render or in an effect. Replaces React's white-screen-of-death and
 * the default Next dev overlay with a friendly recovery screen.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Log to console so it shows up in DevTools — useful for dev debugging
  useEffect(() => {
    console.error("[ink/error]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md px-5 sm:px-6 pt-20 sm:pt-32 pb-12 text-center">
      <div
        aria-hidden
        className="font-hanzi text-[160px] sm:text-[200px] leading-none text-cinnabar-deep/40 mb-2"
        style={{
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontWeight: 400,
          letterSpacing: "-0.05em",
        }}
      >
        漏
      </div>

      <div className="text-[11px] uppercase tracking-[0.32em] text-cinnabar-deep font-bold mb-2">
        Something broke
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
        That didn&apos;t work.
      </h1>
      <p className="text-sm text-muted-foreground leading-relaxed mb-4">
        We logged the issue. Try again — most of the time it&apos;s a stale
        cache or a hiccup with one of our APIs.
      </p>

      {/* Show the actual error message in a quiet box. Helps when reporting. */}
      {error.message && (
        <details className="text-left mb-7">
          <summary className="text-xs text-muted-foreground hover:text-foreground cursor-pointer underline underline-offset-2 font-semibold">
            See the technical message
          </summary>
          <div className="mt-2 rounded-2xl border border-border bg-surface px-3 py-2.5 text-xs text-foreground/80 font-mono break-words leading-relaxed">
            {error.message}
            {error.digest && (
              <div className="mt-1 text-muted-foreground">id: {error.digest}</div>
            )}
          </div>
        </details>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 active:scale-[0.97] transition-all"
        >
          Try again
        </button>
        <BackButton fallbackHref="/today" label="Back" variant="pill" />
      </div>
    </div>
  );
}
