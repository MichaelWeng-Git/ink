import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Game tile — App Store / GameKit-style. Each card is a colored gradient
 * surface with the illustration as the dominant element (InkBuddy in a
 * mode-specific role), title pinned bottom-left, optional badge top-right.
 *
 * Previous attempts:
 *   v1: rainbow gradients + cover SVG + 3-icon stat row → "kids cereal"
 *   v2: editorial cream cards + just hanzi text → "no game feel"
 *   v3 (this): colored tiles with real illustration, App Store-clean
 *
 * The illustration is the brand-builder; the text is small and clean
 * underneath so it doesn't fight the art. Each game gets its own
 * distinctive cover (RankedDuelCover, WordDragonCover, etc.) so users
 * can recognize them at a glance, like recognizing app icons.
 */

type Stat = { icon: string; label: string };

export type Badge = {
  label: string;
  tone: "new" | "daily" | "hot" | "live" | "played" | "best";
};

export type GameCardProps = {
  href: string;
  title: string;
  subtitle: string;
  /** Background gradient — gives the tile its mode identity */
  background: string;
  /** SVG illustration that fills the upper portion of the card */
  cover: ReactNode;
  stats: Stat[];
  /** Optional status chip — NEW, HOT, BEST, etc. */
  badge?: Badge;
  /** Backward-compat shim — old call sites pass these but we ignore them
      in this design. Optional so new call sites don't need to set them. */
  hanzi?: string;
  tint?: string;
  cta?: string;
};

const BADGE_TONES: Record<Badge["tone"], { bg: string; text: string }> = {
  new:    { bg: "#FFE066",                text: "#3D2A05" },
  daily:  { bg: "rgba(255,255,255,0.95)", text: "#3D2A05" },
  hot:    { bg: "#1a1a1a",                text: "#FFE066" },
  live:   { bg: "var(--jade)",            text: "#fff" },
  played: { bg: "rgba(255,255,255,0.95)", text: "#1a1a1a" },
  best:   { bg: "#1a1a1a",                text: "#FFE066" },
};

export default function GameCard({
  href,
  title,
  subtitle,
  background,
  cover,
  stats,
  badge,
}: GameCardProps) {
  // Subtitle is "中文 · english" — split for kicker placement
  const [zh, en] = subtitle.split(" · ");

  return (
    <Link
      href={href}
      className="press group relative block rounded-3xl overflow-hidden transition-all"
      style={{
        aspectRatio: "5 / 4",
        background,
        boxShadow: "0 8px 18px -6px color-mix(in oklab, black 22%, transparent), 0 12px 28px -10px rgba(20,20,30,0.18)",
      }}
    >
      {/* Illustration — fills the card, behind the text panel */}
      <div className="absolute inset-0">{cover}</div>

      {/* Optional status chip — top-right */}
      {badge && (
        <span
          className="absolute top-3 right-3 z-10 inline-flex items-center h-6 px-2.5 rounded-full text-[10px] uppercase tracking-[0.2em] font-extrabold"
          style={{
            background: BADGE_TONES[badge.tone].bg,
            color: BADGE_TONES[badge.tone].text,
            boxShadow: "0 4px 6px -2px rgba(0,0,0,0.18)",
          }}
        >
          {badge.label}
        </span>
      )}

      {/* Bottom title panel — a clean rect of white-on-translucent-ink
          so the title is legible over any illustration. */}
      <div
        className="absolute bottom-0 left-0 right-0 p-4 pt-10"
        style={{
          background:
            "linear-gradient(0deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.0) 100%)",
        }}
      >
        {zh && (
          <div className="text-[10px] uppercase tracking-[0.28em] font-extrabold text-white/80 mb-0.5">
            {zh}
          </div>
        )}
        <h3 className="text-white text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
          {title}
        </h3>
        {en && (
          <p className="text-white/85 text-[12px] leading-snug mt-0.5 truncate">
            {en}
          </p>
        )}
        {stats.length > 0 && (
          <div className="mt-2 flex items-center gap-2 flex-wrap text-[10px] uppercase tracking-[0.18em] font-extrabold text-white/75">
            {stats.map((s, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                {s.label}
                {i < stats.length - 1 && (
                  <span className="ml-2 text-white/30">·</span>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
