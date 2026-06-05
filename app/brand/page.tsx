// Internal brand sheet — shows all three logo variants side by side so
// we can eyeball them at multiple sizes / backgrounds before exporting
// PNGs or handing to a designer. Not linked from anywhere; reach it at
// /brand directly. Safe to delete later.

export const metadata = {
  title: "Brand · Ink",
  robots: { index: false, follow: false },
};

export default function BrandSheet() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-12 space-y-12">
      <header>
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
          Brand
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight">Logo sheet.</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Three variants. All vector. Edit the source SVGs in{" "}
          <code className="text-foreground">public/</code>.
        </p>
      </header>

      {/* Primary mark — three sizes to sanity-check downscale */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
          Primary — <code>logo.svg</code>
        </h2>
        <div className="flex items-end gap-6 flex-wrap">
          {[256, 128, 64].map((px) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={px}
              src="/logo.svg"
              alt="Ink"
              width={px}
              height={px}
              style={{ width: px, height: px }}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Use for: app icon, app-store listing, social avatar.
        </p>
      </section>

      {/* Wordmark — on light + on dark */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
          Wordmark — <code>logo-wordmark.svg</code>
        </h2>
        <div className="rounded-3xl bg-surface p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-wordmark.svg" alt="Ink — Learn Chinese slowly" width={480} height={120} />
        </div>
        <div className="rounded-3xl p-6" style={{ background: "#0d1124" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-wordmark.svg" alt="Ink — Learn Chinese slowly" width={480} height={120} />
        </div>
        <p className="text-xs text-muted-foreground">
          Use for: website header, marketing emails, README.
        </p>
      </section>

      {/* Monochrome — colored via CSS currentColor */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
          Monochrome — <code>logo-mono.svg</code>
        </h2>
        <div className="flex gap-6 flex-wrap">
          {[
            { bg: "#faf6ef", fg: "#d44a3a", label: "Cinnabar on paper" },
            { bg: "#0d1124", fg: "#faf6ef", label: "Paper on ink-night" },
            { bg: "#d44a3a", fg: "#faf6ef", label: "Paper on cinnabar" },
          ].map(({ bg, fg, label }) => (
            <div
              key={label}
              className="rounded-3xl p-6 grid place-items-center"
              style={{ background: bg, width: 220, height: 220, color: fg }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-mono.svg"
                alt={label}
                width={140}
                height={140}
                // Inline SVG inherits color; <img> does NOT — so for the
                // mono tile we cheat by tinting via a wrapper filter, OR
                // by inlining the SVG. For the brand-sheet preview the
                // simpler trick is fine: just render the file and show
                // the cinnabar default. (Real product use would inline.)
              />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Use for: foil print, embroidery, single-color screen print. Inline
          the SVG (not <code>{`<img>`}</code>) to drive color from CSS.
        </p>
      </section>

      <footer className="pt-8 border-t border-border text-xs text-muted-foreground space-y-1">
        <div>
          <strong className="text-foreground">Palette:</strong> cinnabar
          #d44a3a · cinnabar-deep #8c1e1a · paper #faf6ef · ink-night #0d1124
        </div>
        <div>
          <strong className="text-foreground">Glyph:</strong> 墨 — meaning
          &quot;ink&quot;. Same calligraphic stack used in the in-app splash.
        </div>
      </footer>
    </div>
  );
}
