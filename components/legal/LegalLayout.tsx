import BackButton from "@/components/ui/BackButton";

/**
 * Shared layout for /about, /privacy, /terms — gives every static
 * legal-ish page the same shape:
 *
 *   BackButton (honey pill)
 *   eyebrow (small uppercase tracking)
 *   big extrabold title
 *   updated-at line
 *   sectioned content
 *
 * Before this, each page rolled its own header — /about used the
 * deprecated Badge + InkMotifs combo, /privacy and /terms shared a
 * pattern but had subtle drift. Now they all read as one product.
 */
export default function LegalLayout({
  eyebrow,
  title,
  lastUpdated,
  children,
  backHref = "/profile",
}: {
  eyebrow: string;
  title: string;
  lastUpdated?: string;
  children: React.ReactNode;
  backHref?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl px-5 sm:px-6 py-10 sm:py-14">
      <div className="mb-4">
        <BackButton fallbackHref={backHref} label="Back" variant="pill" />
      </div>
      <header className="mb-8">
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
          {eyebrow}
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
          {title}
        </h1>
        {lastUpdated && (
          <p className="text-xs text-muted-foreground leading-relaxed">
            Last updated{" "}
            <time dateTime={lastUpdated}>{lastUpdated}</time>.
          </p>
        )}
      </header>
      <article className="space-y-8">{children}</article>
    </div>
  );
}

/** Section subhead + body. Consistent typography across all 3 pages. */
export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-lg font-extrabold tracking-tight mb-2.5">{title}</h2>
      <div className="text-sm text-foreground/85 leading-relaxed space-y-3">
        {children}
      </div>
    </section>
  );
}
