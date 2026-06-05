import Link from "next/link";

/**
 * Horizontal strip of "Ink-only" features at the top of /today. Surfaces
 * the four things Duolingo / Memrise / generic vocab apps don't have:
 *
 *   • 墨 — Mò Mò AI conversation pet (voice + text)
 *   • 赛 — Ranked card duel ladder (青铜 → 墨)
 *   • 铺 — Real-world scenario roleplay at 老王's tea shop
 *   • 写 — Handwriting practice scored by AI
 *
 * Designed so a brand-new user opens /today and sees, in the first
 * frame, "wait, this isn't just another lesson path." Each chip is a
 * one-tap entry into that feature. Horizontally scrollable on phones
 * (the strip is allowed to bleed past the right edge); fits in one
 * row on desktop.
 *
 * Visually quiet on purpose — the section banner below it is the
 * primary hero, this is just an "also try" rail.
 */

const FEATURES: {
  href: string;
  icon: string;
  iconColor: string;
  iconBg: string;
  label: string;
  sub: string;
}[] = [
  {
    href: "/momo",
    icon: "墨",
    iconColor: "white",
    iconBg: "var(--plum)",
    label: "Mò Mò chat",
    sub: "Voice AI",
  },
  {
    href: "/duel",
    icon: "赛",
    iconColor: "white",
    iconBg: "var(--cinnabar)",
    label: "Ranked duel",
    sub: "Climb the ranks",
  },
  {
    href: "/work",
    icon: "铺",
    iconColor: "white",
    iconBg: "var(--apricot)",
    label: "Tea shop",
    sub: "Roleplay scenario",
  },
  {
    href: "/write",
    icon: "写",
    iconColor: "white",
    iconBg: "var(--jade)",
    label: "Handwriting",
    sub: "AI scores your strokes",
  },
];

export default function InkOnlyStrip() {
  return (
    <div className="mb-5 -mx-4 sm:mx-0">
      <div className="px-4 sm:px-0 mb-2">
        <div className="text-[10px] uppercase tracking-[0.32em] text-muted-foreground font-extrabold">
          Only on Ink
        </div>
      </div>
      <div className="flex gap-2.5 overflow-x-auto px-4 sm:px-0 pb-1 -mb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FEATURES.map((f) => (
          <Link
            key={f.href}
            href={f.href}
            className="group shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-surface card-float hover:-translate-y-0.5 transition-transform"
          >
            <div
              aria-hidden
              className="grid place-items-center w-9 h-9 rounded-xl font-hanzi text-base leading-none shrink-0 select-none"
              style={{
                background: f.iconBg,
                color: f.iconColor,
                fontWeight: 700,
                boxShadow: `0 4px 6px -2px color-mix(in oklab, ${f.iconBg} 60%, black)`,
              }}
            >
              {f.icon}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-extrabold tracking-tight leading-tight">
                {f.label}
              </div>
              <div className="text-[10px] text-muted-foreground truncate">
                {f.sub}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
