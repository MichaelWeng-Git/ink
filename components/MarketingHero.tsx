import Link from "next/link";

/**
 * Landing-page hero — Stripe/Apple-style full-bleed dark spread.
 *
 * The previous landing hero was a two-column cream layout with a small
 * "Try It" widget on the right. It read as "demo embedded in marketing
 * page" rather than a confident product statement. This version is the
 * confident statement:
 *
 *   - Full viewport height (`min-h-svh`), pure edge-to-edge
 *   - Deep ink-blue mesh gradient with cinnabar warmth bleeding in
 *   - SVG film grain so the gradient feels photographed, not plastic
 *   - 200-300px brush-script watermark hanzi 墨
 *   - Massive 墨. + "Learn Chinese, the patient way." headline
 *   - Two CTAs — "Start free" (primary white pill) + "Sign in" (ghost)
 *
 * Pairs with the marketing nav above and the BUDDY / HOW sections
 * below; the dark hero hands off into the cream sections like an Apple
 * product page flips from product shot into spec sheet.
 */
export default function MarketingHero() {
  return (
    <section
      className="relative w-full overflow-hidden text-white -mt-px"
      style={{
        minHeight: "min(100svh, 920px)",
        background: `
          radial-gradient(at 80% 90%, color-mix(in oklab, var(--cinnabar) 70%, transparent) 0%, transparent 55%),
          radial-gradient(at 10% 10%, color-mix(in oklab, var(--plum) 50%, transparent) 0%, transparent 50%),
          radial-gradient(at 50% 50%, #1b2240 0%, #0a0f1f 80%)
        `,
      }}
    >
      {/* (Removed the full-screen feTurbulence film-grain filter — it
          repaints the whole viewport every frame and froze mobile
          Safari. The gradient alone reads fine.) */}

      {/* Brush 墨 watermark, bleeding off the right edge */}
      <span
        aria-hidden
        className="absolute select-none pointer-events-none"
        style={{
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontWeight: 400,
          fontSize: "clamp(380px, 50vw, 720px)",
          lineHeight: 0.78,
          color: "rgba(255,255,255,0.05)",
          right: "-12%",
          top: "-8%",
          letterSpacing: "-0.08em",
          transform: "rotate(-4deg)",
        }}
      >
        墨
      </span>

      <div className="relative mx-auto max-w-6xl px-6 sm:px-10 lg:px-12 pt-24 sm:pt-32 lg:pt-40 pb-20">
        {/* Kicker */}
        <div
          className="text-[11px] uppercase tracking-[0.42em] font-extrabold mb-8 sm:mb-10"
          style={{ color: "rgba(255,255,255,0.55)" }}
        >
          INK · 慢就是快
        </div>

        {/* Massive bilingual headline */}
        <h1 className="font-extrabold tracking-tight mb-8" style={{ letterSpacing: "-0.04em" }}>
          <span
            className="block font-hanzi text-white"
            style={{
              fontSize: "clamp(96px, 16vw, 200px)",
              lineHeight: 0.92,
              fontWeight: 700,
            }}
          >
            墨.
          </span>
          <span
            className="block mt-2"
            style={{
              fontSize: "clamp(36px, 6vw, 76px)",
              lineHeight: 1.02,
              fontWeight: 800,
              color: "rgba(255,255,255,0.94)",
            }}
          >
            Learn Chinese,
            <br />
            the patient way.
          </span>
        </h1>

        {/* Subhead */}
        <p
          className="max-w-2xl mb-10 text-white/70 leading-relaxed"
          style={{ fontSize: "clamp(17px, 1.4vw, 22px)" }}
        >
          Six words a day. No streaks, no leaderboards, no owl. A quiet ink-dot
          companion that waits with you — and a real curriculum from HSK 1 through 9.
        </p>

        {/* CTAs */}
        <div className="flex flex-wrap items-center gap-3 mb-16">
          <Link
            href="/today"
            className="press inline-flex items-center justify-center rounded-full bg-white text-[#0a0f1f] font-extrabold tracking-tight transition-all hover:scale-[1.02]"
            style={{
              height: "clamp(56px, 6vw, 68px)",
              padding: "0 clamp(28px, 3vw, 40px)",
              fontSize: "clamp(15px, 1.2vw, 18px)",
              boxShadow: "0 12px 32px -11px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.08)",
            }}
          >
            Start free
            <span className="ml-2 text-xl">→</span>
          </Link>
          <Link
            href="/login"
            className="press inline-flex items-center justify-center rounded-full font-extrabold tracking-tight text-white/85 hover:text-white"
            style={{
              height: "clamp(56px, 6vw, 68px)",
              padding: "0 clamp(20px, 2vw, 28px)",
              fontSize: "clamp(14px, 1.1vw, 16px)",
              border: "1px solid rgba(255,255,255,0.18)",
            }}
          >
            Sign in
          </Link>
        </div>

        {/* Quiet feature line — now real links so taps actually go
            somewhere (they were inert <span>s before). */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-white/65">
          <FeatureLink href="/momo"  hanzi="墨" label="Mò Mò chat" />
          <FeatureLink href="/duel"  hanzi="赛" label="Ranked duel" />
          <FeatureLink href="/work"  hanzi="铺" label="Tea-shop roleplay" />
          <FeatureLink href="/write" hanzi="写" label="Handwriting" />
        </div>
      </div>

      {/* Scroll-down hint */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-6 text-white/55 flex flex-col items-center gap-1">
        <span className="text-[10px] uppercase tracking-[0.42em] font-extrabold">
          The story
        </span>
        <span className="animate-bounce text-base leading-none">↓</span>
      </div>
    </section>
  );
}

function FeatureLink({ href, hanzi, label }: { href: string; hanzi: string; label: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 hover:text-white transition-colors">
      <span
        aria-hidden
        className="font-hanzi text-lg leading-none"
        style={{ fontWeight: 700 }}
      >
        {hanzi}
      </span>
      <span className="text-[13px] font-bold tracking-tight group-hover:underline underline-offset-4">{label}</span>
    </Link>
  );
}
