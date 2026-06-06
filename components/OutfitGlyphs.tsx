/**
 * Bespoke cartoon SVG glyphs for the Vault outfit catalogue. User
 * called the original iOS-emoji glyphs out: "那些 icon 不要用 iOS
 * 自带的，你自己生成几个卡通一点的". Each outfit now ships with a
 * hand-built vector — same friendly round-shape language used across
 * the rest of the app's mascot art.
 *
 * Everything renders white on the caller's accent tile. No external
 * images. All glyphs share a 56-unit viewBox so the calling layout
 * (Vault collection tile / reveal overlay) gets identical fit.
 */

import type { CSSProperties } from "react";

type GlyphProps = { size?: number };

function frame(children: React.ReactNode, size: number) {
  return (
    <svg
      viewBox="0 0 56 56"
      width={size}
      height={size}
      aria-hidden
      style={{ display: "block" }}
    >
      {children}
    </svg>
  );
}

/* ─── Commons ─────────────────────────────────────────────────── */

/** straw-hat — round bowler with a wide brim + ribbon */
function StrawHat({ size = 56 }: GlyphProps) {
  return frame(
    <g fill="currentColor" stroke="none">
      <ellipse cx={28} cy={42} rx={22} ry={5} opacity={0.95} />
      <path
        d="M12 38 C 12 22, 18 12, 28 12 C 38 12, 44 22, 44 38 z"
        opacity={0.95}
      />
      {/* Ribbon band */}
      <rect x={13} y={34} width={30} height={4} fill="#0f121c" opacity={0.55} />
      <path d="M22 34 L 19 30 L 25 34 z" fill="#0f121c" opacity={0.55} />
    </g>,
    size,
  );
}

/** scarf — wrapped + two trailing ends */
function Scarf({ size = 56 }: GlyphProps) {
  return frame(
    <g fill="currentColor" stroke="none">
      {/* Neck wrap */}
      <path
        d="M14 18 Q 28 8, 42 18 L 42 26 Q 28 18, 14 26 z"
        opacity={0.95}
      />
      {/* Left tail */}
      <path d="M14 26 L 12 46 L 22 44 L 24 28 z" opacity={0.9} />
      {/* Right tail */}
      <path d="M42 26 L 44 42 L 36 46 L 32 28 z" opacity={0.9} />
      {/* Fringe */}
      <rect x={13} y={45} width={1.5} height={3} fill="#0f121c" opacity={0.35} />
      <rect x={17} y={45} width={1.5} height={3} fill="#0f121c" opacity={0.35} />
      <rect x={20} y={45} width={1.5} height={3} fill="#0f121c" opacity={0.35} />
      <rect x={36} y={45} width={1.5} height={3} fill="#0f121c" opacity={0.35} />
      <rect x={39} y={45} width={1.5} height={3} fill="#0f121c" opacity={0.35} />
      <rect x={42} y={45} width={1.5} height={3} fill="#0f121c" opacity={0.35} />
    </g>,
    size,
  );
}

/** glasses — round frame, two lenses + bridge */
function Glasses({ size = 56 }: GlyphProps) {
  return frame(
    <g fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round">
      <circle cx={18} cy={30} r={9} />
      <circle cx={38} cy={30} r={9} />
      <line x1={26} y1={30} x2={30} y2={30} />
      {/* Earpieces */}
      <path d="M9 28 L 4 26" />
      <path d="M47 28 L 52 26" />
      {/* Lens shine */}
      <circle cx={15} cy={27} r={2} fill="white" stroke="none" opacity={0.6} />
      <circle cx={35} cy={27} r={2} fill="white" stroke="none" opacity={0.6} />
    </g>,
    size,
  );
}

/** bamboo — stalk + two leaves */
function Bamboo({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Stalk */}
      <rect x={24} y={10} width={8} height={38} rx={3} fill="currentColor" />
      <rect x={22} y={20} width={12} height={2.5} rx={1} fill="#0f121c" opacity={0.4} />
      <rect x={22} y={32} width={12} height={2.5} rx={1} fill="#0f121c" opacity={0.4} />
      {/* Left leaf */}
      <path
        d="M24 16 Q 8 18, 6 28 Q 18 24, 24 22 z"
        fill="currentColor"
        opacity={0.85}
      />
      {/* Right leaf */}
      <path
        d="M32 16 Q 48 18, 50 28 Q 38 24, 32 22 z"
        fill="currentColor"
        opacity={0.85}
      />
    </g>,
    size,
  );
}

/** fan — splayed folding fan */
function Fan({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Body */}
      <path
        d="M28 50 L 6 22 A 28 28 0 0 1 50 22 z"
        fill="currentColor"
        opacity={0.95}
      />
      {/* Ribs */}
      <line x1={28} y1={50} x2={10} y2={26} stroke="#0f121c" strokeOpacity={0.35} strokeWidth={1.4} />
      <line x1={28} y1={50} x2={18} y2={18} stroke="#0f121c" strokeOpacity={0.35} strokeWidth={1.4} />
      <line x1={28} y1={50} x2={28} y2={14} stroke="#0f121c" strokeOpacity={0.35} strokeWidth={1.4} />
      <line x1={28} y1={50} x2={38} y2={18} stroke="#0f121c" strokeOpacity={0.35} strokeWidth={1.4} />
      <line x1={28} y1={50} x2={46} y2={26} stroke="#0f121c" strokeOpacity={0.35} strokeWidth={1.4} />
      {/* Pivot */}
      <circle cx={28} cy={50} r={3} fill="#0f121c" opacity={0.55} />
    </g>,
    size,
  );
}

/** lantern — paper lantern with tassel */
function Lantern({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Top + bottom caps */}
      <rect x={20} y={8} width={16} height={4} rx={1.5} fill="currentColor" />
      <rect x={20} y={42} width={16} height={4} rx={1.5} fill="currentColor" />
      {/* Body */}
      <ellipse cx={28} cy={27} rx={16} ry={17} fill="currentColor" opacity={0.95} />
      {/* Vertical seams */}
      <line x1={18} y1={14} x2={18} y2={40} stroke="#0f121c" strokeOpacity={0.4} strokeWidth={1.2} />
      <line x1={28} y1={12} x2={28} y2={42} stroke="#0f121c" strokeOpacity={0.4} strokeWidth={1.2} />
      <line x1={38} y1={14} x2={38} y2={40} stroke="#0f121c" strokeOpacity={0.4} strokeWidth={1.2} />
      {/* Tassel */}
      <line x1={28} y1={46} x2={28} y2={52} stroke="currentColor" strokeWidth={2.5} />
      <circle cx={28} cy={53} r={2.5} fill="currentColor" />
    </g>,
    size,
  );
}

/* ─── Rares ───────────────────────────────────────────────────── */

/** tea-master — teacup + 3 steam wisps */
function TeaMaster({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Cup */}
      <path
        d="M14 26 L 42 26 L 38 44 Q 28 50, 18 44 z"
        fill="currentColor"
      />
      {/* Handle */}
      <path
        d="M42 30 Q 50 32, 46 40 Q 44 36, 42 36 z"
        fill="currentColor"
      />
      {/* Rim line */}
      <ellipse cx={28} cy={26} rx={14} ry={3} fill="#0f121c" opacity={0.35} />
      {/* Tea liquid */}
      <ellipse cx={28} cy={26} rx={11.5} ry={2.2} fill="#1c2a3a" opacity={0.55} />
      {/* Steam wisps */}
      <path
        d="M22 18 Q 20 14, 22 10 Q 24 14, 22 18"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        opacity={0.85}
      />
      <path
        d="M28 16 Q 26 12, 28 8 Q 30 12, 28 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        opacity={0.85}
      />
      <path
        d="M34 18 Q 32 14, 34 10 Q 36 14, 34 18"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        opacity={0.85}
      />
    </g>,
    size,
  );
}

/** ink-brush — bamboo handle + black bristles tapering to a point */
function InkBrush({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Handle */}
      <rect x={26} y={6} width={6} height={26} rx={2.4} fill="currentColor" />
      <rect x={24} y={14} width={10} height={2} fill="#0f121c" opacity={0.45} />
      <rect x={24} y={22} width={10} height={2} fill="#0f121c" opacity={0.45} />
      {/* Ferrule */}
      <rect x={23} y={31} width={12} height={5} rx={1.5} fill="currentColor" />
      {/* Bristles — taper from wide ferrule to a point */}
      <path
        d="M23 36 L 29 52 L 35 36 z"
        fill="#0f121c"
        opacity={0.92}
      />
      {/* Highlight on bristles */}
      <path
        d="M28 36 L 29 50"
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.5}
      />
    </g>,
    size,
  );
}

/** moon-rabbit — crescent + rabbit silhouette */
function MoonRabbit({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Crescent moon backdrop */}
      <path
        d="M48 16 a14 14 0 1 0 0 24 a10 10 0 1 1 0 -24 z"
        fill="currentColor"
        opacity={0.35}
      />
      {/* Rabbit body */}
      <ellipse cx={24} cy={36} rx={12} ry={10} fill="currentColor" />
      {/* Ears */}
      <ellipse cx={18} cy={18} rx={3.5} ry={9} fill="currentColor" />
      <ellipse cx={30} cy={18} rx={3.5} ry={9} fill="currentColor" />
      <ellipse cx={18} cy={19} rx={1.5} ry={5} fill="#0f121c" opacity={0.35} />
      <ellipse cx={30} cy={19} rx={1.5} ry={5} fill="#0f121c" opacity={0.35} />
      {/* Eyes */}
      <circle cx={20} cy={34} r={1.6} fill="#0f121c" />
      <circle cx={28} cy={34} r={1.6} fill="#0f121c" />
      {/* Nose */}
      <circle cx={24} cy={38} r={1.2} fill="#0f121c" opacity={0.75} />
    </g>,
    size,
  );
}

/** koi-charm — round fish with scales + tail */
function KoiCharm({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Body */}
      <ellipse cx={26} cy={30} rx={16} ry={11} fill="currentColor" />
      {/* Tail */}
      <path d="M42 30 L 52 20 L 50 32 L 52 44 z" fill="currentColor" />
      {/* Top fin */}
      <path d="M26 18 L 30 10 L 32 20 z" fill="currentColor" opacity={0.85} />
      {/* Eye */}
      <circle cx={18} cy={28} r={2.4} fill="white" />
      <circle cx={18} cy={28} r={1.2} fill="#0f121c" />
      {/* Scale dots */}
      <circle cx={28} cy={28} r={1.4} fill="#0f121c" opacity={0.35} />
      <circle cx={34} cy={26} r={1.4} fill="#0f121c" opacity={0.35} />
      <circle cx={33} cy={32} r={1.4} fill="#0f121c" opacity={0.35} />
      <circle cx={28} cy={34} r={1.4} fill="#0f121c" opacity={0.35} />
      <circle cx={38} cy={30} r={1.4} fill="#0f121c" opacity={0.35} />
    </g>,
    size,
  );
}

/* ─── Legendaries ─────────────────────────────────────────────── */

/** dragon-robe — stylised dragon coil */
function DragonRobe({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Body coil — figure-8 made of two ovals */}
      <ellipse cx={20} cy={22} rx={11} ry={7} fill="currentColor" transform="rotate(-20 20 22)" />
      <ellipse cx={36} cy={34} rx={11} ry={7} fill="currentColor" transform="rotate(20 36 34)" />
      {/* Head — diamond-ish snout on the upper-left */}
      <path
        d="M8 18 L 16 12 L 22 18 L 18 22 L 12 22 z"
        fill="currentColor"
      />
      {/* Horns */}
      <path d="M14 12 L 12 4 L 16 10 z" fill="currentColor" />
      <path d="M18 12 L 22 4 L 20 12 z" fill="currentColor" />
      {/* Eye */}
      <circle cx={15} cy={17} r={1.8} fill="white" />
      <circle cx={15.4} cy={17.2} r={0.9} fill="#0f121c" />
      {/* Tail flick on bottom-right */}
      <path
        d="M44 38 L 52 44 L 46 46 L 42 42 z"
        fill="currentColor"
      />
      {/* Spine spikes */}
      <path d="M22 20 L 24 16 L 26 20" stroke="#0f121c" strokeOpacity={0.35} strokeWidth={1.3} fill="none" />
      <path d="M30 26 L 32 22 L 34 26" stroke="#0f121c" strokeOpacity={0.35} strokeWidth={1.3} fill="none" />
    </g>,
    size,
  );
}

/** phoenix — stylised firebird with fanned tail */
function Phoenix({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Tail flames — three feathers */}
      <path
        d="M16 50 Q 8 42, 12 28 Q 18 38, 20 50 z"
        fill="currentColor"
        opacity={0.55}
      />
      <path
        d="M24 52 Q 18 42, 22 22 Q 28 36, 28 52 z"
        fill="currentColor"
        opacity={0.85}
      />
      <path
        d="M32 50 Q 30 40, 34 24 Q 36 38, 36 50 z"
        fill="currentColor"
        opacity={0.55}
      />
      {/* Body */}
      <path
        d="M30 14 Q 18 18, 24 30 Q 30 32, 38 28 Q 44 22, 38 14 z"
        fill="currentColor"
      />
      {/* Crest */}
      <path d="M30 10 L 32 2 L 36 12 z" fill="currentColor" />
      {/* Beak */}
      <path d="M44 22 L 52 24 L 44 26 z" fill="currentColor" />
      {/* Eye */}
      <circle cx={36} cy={22} r={2} fill="white" />
      <circle cx={36.4} cy={22.2} r={1} fill="#0f121c" />
    </g>,
    size,
  );
}

/* ─── Lock (replaces 🔒 emoji on un-owned tiles) ───────────────── */

function LockGlyph({ size = 56 }: GlyphProps) {
  return frame(
    <g stroke="none">
      {/* Shackle */}
      <path
        d="M19 22 L 19 16 a9 9 0 0 1 18 0 L 37 22"
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.85}
      />
      {/* Body */}
      <rect x={14} y={22} width={28} height={22} rx={3.5} fill="currentColor" opacity={0.9} />
      {/* Keyhole */}
      <circle cx={28} cy={31} r={2.4} fill="#0f121c" opacity={0.55} />
      <rect x={27} y={31} width={2} height={6} fill="#0f121c" opacity={0.55} />
    </g>,
    size,
  );
}

/* ─── Resolver + public component ─────────────────────────────── */

const GLYPHS: Record<string, (p: GlyphProps) => React.ReactElement> = {
  "straw-hat":   StrawHat,
  "scarf":       Scarf,
  "glasses":     Glasses,
  "bamboo":      Bamboo,
  "fan":         Fan,
  "lantern":     Lantern,
  "tea-master":  TeaMaster,
  "ink-brush":   InkBrush,
  "moon-rabbit": MoonRabbit,
  "koi-charm":   KoiCharm,
  "dragon-robe": DragonRobe,
  "phoenix":     Phoenix,
};

/** Public — pick a glyph by outfit id. Unknown ids fall back to a
 *  neutral circle so the UI never paints a question mark. */
export function OutfitGlyph({
  id,
  size = 40,
  muted = false,
}: {
  id: string;
  size?: number;
  muted?: boolean;
}) {
  const Cmp = GLYPHS[id];
  const style: CSSProperties = {
    display: "inline-grid",
    placeItems: "center",
    color: "white",
    opacity: muted ? 0.55 : 1,
    filter: muted ? "grayscale(0.5)" : undefined,
  };
  if (!Cmp) {
    return (
      <span aria-hidden style={style}>
        <svg viewBox="0 0 56 56" width={size} height={size}>
          <circle cx={28} cy={28} r={18} fill="currentColor" opacity={0.85} />
        </svg>
      </span>
    );
  }
  return (
    <span aria-hidden style={style}>
      <Cmp size={size} />
    </span>
  );
}

/** Public lock glyph — replaces the iOS 🔒 emoji on un-owned tiles. */
export function OutfitLockGlyph({ size = 40 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        display: "inline-grid",
        placeItems: "center",
        color: "rgba(13,17,36,0.4)",
      }}
    >
      <LockGlyph size={size} />
    </span>
  );
}
