/**
 * Per-enemy monster glyphs for Ink Rumble's level select. The seal
 * hanzi tile (灵/竹/兔/龙/凤) was a placeholder — per user "可以自己
 * 生成个怪兽加在那里" — each enemy now gets its own simple SVG
 * creature drawn in white over the accent-coloured tile.
 *
 * Vector-only, no images / no fonts beyond the system. Each glyph is
 * sized to a 56-unit viewBox so the calling tile (which renders at
 * 56×56) gets a clean fit. Stroke + fill use currentColor so the tile
 * can re-tint via CSS for locked / faded states.
 */

import type { EnemyAccent } from "@/lib/ink-rumble";

type Props = { size?: number; muted?: boolean };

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

/* Level 1 — Ink Spirit: a teardrop blob with two eyes. */
function InkSpirit({ size = 56 }: Props) {
  return frame(
    <g fill="currentColor" stroke="none">
      {/* Body — classic ink drop */}
      <path
        d="M28 8 C 18 22, 12 30, 12 38 a16 16 0 0 0 32 0 c 0 -8 -6 -16 -16 -30 z"
        opacity={0.95}
      />
      {/* Eye whites */}
      <circle cx={22} cy={36} r={4.2} fill="white" />
      <circle cx={34} cy={36} r={4.2} fill="white" />
      {/* Pupils */}
      <circle cx={22.6} cy={36.4} r={2} fill="#0f121c" />
      <circle cx={34.6} cy={36.4} r={2} fill="#0f121c" />
    </g>,
    size,
  );
}

/* Level 2 — Bamboo Guardian: bamboo segment with two leaves + eyes. */
function BambooGuardian({ size = 56 }: Props) {
  return frame(
    <g stroke="none">
      {/* Bamboo stalk */}
      <rect x={18} y={10} width={20} height={36} rx={5} fill="currentColor" opacity={0.92} />
      {/* Joint rings */}
      <rect x={16} y={20} width={24} height={3} rx={1.5} fill="white" opacity={0.65} />
      <rect x={16} y={34} width={24} height={3} rx={1.5} fill="white" opacity={0.65} />
      {/* Leaves */}
      <path d="M18 14 C 8 10, 4 18, 12 22 z" fill="currentColor" opacity={0.85} />
      <path d="M38 14 C 48 10, 52 18, 44 22 z" fill="currentColor" opacity={0.85} />
      {/* Eyes */}
      <circle cx={24} cy={28} r={2.6} fill="white" />
      <circle cx={32} cy={28} r={2.6} fill="white" />
      <circle cx={24.2} cy={28.2} r={1.2} fill="#0f121c" />
      <circle cx={32.2} cy={28.2} r={1.2} fill="#0f121c" />
    </g>,
    size,
  );
}

/* Level 3 — Moon Rabbit Sage: rabbit silhouette with crescent moon. */
function MoonRabbit({ size = 56 }: Props) {
  return frame(
    <g stroke="none">
      {/* Moon backdrop */}
      <path
        d="M44 16 a12 12 0 1 0 0 24 a9 9 0 1 1 0 -24 z"
        fill="white"
        opacity={0.22}
      />
      {/* Body */}
      <ellipse cx={26} cy={36} rx={12} ry={11} fill="currentColor" />
      {/* Ears */}
      <ellipse cx={20} cy={18} rx={3.5} ry={9} fill="currentColor" />
      <ellipse cx={32} cy={18} rx={3.5} ry={9} fill="currentColor" />
      {/* Ear inner */}
      <ellipse cx={20} cy={19} rx={1.6} ry={5} fill="white" opacity={0.45} />
      <ellipse cx={32} cy={19} rx={1.6} ry={5} fill="white" opacity={0.45} />
      {/* Eyes */}
      <circle cx={22} cy={34} r={1.8} fill="white" />
      <circle cx={30} cy={34} r={1.8} fill="white" />
      {/* Nose */}
      <circle cx={26} cy={38} r={1.3} fill="white" opacity={0.8} />
    </g>,
    size,
  );
}

/* Level 4 — Dragon Scholar: dragon head with horn + whisker. */
function DragonScholar({ size = 56 }: Props) {
  return frame(
    <g stroke="none">
      {/* Snout / head */}
      <path
        d="M10 32 C 10 22, 22 16, 32 18 C 44 20, 48 30, 46 38 C 38 44, 22 42, 14 40 z"
        fill="currentColor"
      />
      {/* Horn */}
      <path d="M30 14 L 34 6 L 38 16 z" fill="currentColor" />
      {/* Eye */}
      <circle cx={30} cy={28} r={3} fill="white" />
      <circle cx={31} cy={28} r={1.6} fill="#0f121c" />
      {/* Whisker */}
      <path
        d="M12 38 Q 4 42, 8 48"
        fill="none"
        stroke="white"
        strokeOpacity={0.7}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      {/* Teeth */}
      <path d="M14 36 L 16 40 L 18 36 z" fill="white" />
      <path d="M20 36 L 22 40 L 24 36 z" fill="white" />
    </g>,
    size,
  );
}

/* Level 5 — Jade Phoenix: stylised firebird with crest + flame tail. */
function JadePhoenix({ size = 56 }: Props) {
  return frame(
    <g stroke="none">
      {/* Tail flames */}
      <path
        d="M14 46 C 10 36, 16 30, 12 22 C 18 28, 22 36, 18 46 z"
        fill="currentColor"
        opacity={0.6}
      />
      <path
        d="M22 48 C 18 36, 22 28, 20 18 C 26 26, 28 38, 26 48 z"
        fill="currentColor"
        opacity={0.85}
      />
      {/* Body */}
      <path
        d="M30 14 C 22 16, 22 30, 30 32 C 42 32, 46 22, 38 16 z"
        fill="currentColor"
      />
      {/* Crest */}
      <path d="M30 10 L 32 4 L 36 12 z" fill="currentColor" />
      {/* Beak */}
      <path d="M44 20 L 50 22 L 44 24 z" fill="currentColor" />
      {/* Eye */}
      <circle cx={36} cy={22} r={2.2} fill="white" />
      <circle cx={36.4} cy={22.2} r={1} fill="#0f121c" />
    </g>,
    size,
  );
}

/* Generic fallback in case ENEMIES is ever extended without a glyph. */
function GenericGlyph({ size = 56 }: Props) {
  return frame(
    <g fill="currentColor">
      <circle cx={28} cy={28} r={18} opacity={0.9} />
      <circle cx={22} cy={26} r={3} fill="white" />
      <circle cx={34} cy={26} r={3} fill="white" />
      <circle cx={22.5} cy={26.4} r={1.4} fill="#0f121c" />
      <circle cx={34.5} cy={26.4} r={1.4} fill="#0f121c" />
    </g>,
    size,
  );
}

/**
 * Pick a glyph by enemy index — order matches ENEMIES in lib/ink-rumble.
 * (Index, not id, so the data file can rename without breaking visuals.)
 */
export function EnemyMonster({
  index,
  size = 40,
  muted = false,
}: {
  index: number;
  size?: number;
  muted?: boolean;
}) {
  const Cmp = [
    InkSpirit,
    BambooGuardian,
    MoonRabbit,
    DragonScholar,
    JadePhoenix,
  ][index] ?? GenericGlyph;
  return (
    <span
      style={{
        display: "inline-grid",
        placeItems: "center",
        color: "white",
        opacity: muted ? 0.5 : 1,
        filter: muted ? "grayscale(0.6)" : undefined,
      }}
      aria-hidden
    >
      <Cmp size={size} />
    </span>
  );
}

/** Accent-tinted big version for the side preview pane. Same SVG but
 *  on a larger frame. Reuses EnemyMonster + just wraps in a circle. */
export function EnemyMonsterLarge({
  index,
  accent,
  size = 120,
}: {
  index: number;
  accent: EnemyAccent;
  size?: number;
}) {
  // Accent ignored at the SVG level — caller paints the background tile.
  void accent;
  return <EnemyMonster index={index} size={size * 0.78} />;
}
