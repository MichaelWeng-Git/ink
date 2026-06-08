"use client";

import { useEffect } from "react";

/**
 * Global error boundary — the LAST line of defence.
 *
 * Next.js `error.tsx` only catches errors thrown INSIDE the root
 * layout's children. If `app/layout.tsx` itself throws (font loader
 * failure, SplashScreen bug, malformed provider, Supabase client
 * crash before mount, etc.) `error.tsx` never runs — the user gets
 * the framework's "Application error" white screen.
 *
 * `global-error.tsx` is special: Next mounts it with its own <html>
 * + <body> when the root layout fails, so we MUST repeat those tags
 * inline here. Keep it minimal and dependency-free — no Tailwind
 * classes, no app-shell imports, no client libraries beyond React.
 * If this file crashes too, the whole app is gone.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Best-effort logging — wrapped in try because even console can
    // fail in exotic browser contexts.
    try { console.error("[ink/global-error]", error); } catch {}
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "#f5efde",
          color: "#2a2942",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          display: "grid",
          placeItems: "center",
          textAlign: "center",
          padding: 24,
          boxSizing: "border-box",
        }}
      >
        <div style={{ maxWidth: 420, width: "100%" }}>
          <div
            aria-hidden
            style={{
              fontFamily: "'Ma Shan Zheng', serif",
              fontSize: "min(180px, 50vw)",
              lineHeight: 1,
              color: "rgba(192, 57, 43, 0.35)",
              marginBottom: 4,
              userSelect: "none",
            }}
          >
            漏
          </div>
          <div
            style={{
              fontSize: 11,
              letterSpacing: "0.32em",
              textTransform: "uppercase",
              fontWeight: 700,
              color: "#a32a1c",
              marginBottom: 8,
            }}
          >
            Something broke at the root
          </div>
          <h1
            style={{
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: "-0.02em",
              margin: "0 0 12px",
              lineHeight: 1.2,
            }}
          >
            We had to bail.
          </h1>
          <p
            style={{
              fontSize: 14,
              color: "rgba(42, 41, 66, 0.7)",
              lineHeight: 1.55,
              margin: "0 0 24px",
            }}
          >
            A core part of the app failed to load. Tap reload — usually
            it&apos;s a stale cache, and your progress is safe on the cloud.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              height: 44,
              padding: "0 24px",
              borderRadius: 999,
              background: "#2a2942",
              color: "#f5efde",
              fontSize: 14,
              fontWeight: 800,
              letterSpacing: "-0.01em",
              border: "none",
              cursor: "pointer",
              boxShadow: "0 4px 0 rgba(0,0,0,0.25)",
            }}
          >
            Reload
          </button>
          {error?.digest && (
            <div
              style={{
                marginTop: 16,
                fontSize: 11,
                color: "rgba(42, 41, 66, 0.45)",
                fontFamily: "ui-monospace, monospace",
              }}
            >
              id: {error.digest}
            </div>
          )}
        </div>
      </body>
    </html>
  );
}
