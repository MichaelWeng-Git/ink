import Link from "next/link";

export const metadata = {
  title: "404 · Ink",
  description: "Couldn't find that page.",
};

/**
 * Branded 404. The hanzi "找" (to search/seek) is the visual anchor — a quiet
 * acknowledgement that you were looking for something we couldn't hand over.
 */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-5 sm:px-6 pt-20 sm:pt-32 pb-12 fade-up text-center">
      <div
        aria-hidden
        className="font-hanzi text-[160px] sm:text-[200px] leading-none text-muted-foreground/30 mb-2"
        style={{
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontWeight: 400,
          letterSpacing: "-0.05em",
        }}
      >
        找
      </div>

      <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
        404 · Not found
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
        Couldn&apos;t find that page.
      </h1>
      <p className="text-sm text-muted-foreground leading-relaxed mb-7">
        The URL might be old, or you typed it from memory. Either way, your
        progress is safe.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/today"
          className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 active:scale-[0.97] transition-all"
        >
          Back to Today
        </Link>
        <Link
          href="/game"
          className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-background border-2 border-border text-foreground text-sm font-bold hover:border-foreground/40 transition-colors"
        >
          Play a game
        </Link>
      </div>
    </div>
  );
}
