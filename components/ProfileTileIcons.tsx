/**
 * Bespoke SVG glyphs for the /profile tiles. User: "设置里每个地方
 * 都需要有个 logo" + "那个钱的 logo，你要不给它换成一个宝箱的 logo
 * 吧 - 下面的 logo 你再自己选".
 *
 * Each icon is a 24-unit viewBox so the existing OptionTile 44×44 chip
 * holds a 26-28px rendered glyph comfortably. All shapes use
 * currentColor so the apricot/cinnabar/jade/etc. tint of the chip
 * passes through.
 */

type IconProps = { size?: number };

function frame(children: React.ReactNode, size: number) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden
      style={{ display: "block" }}
    >
      {children}
    </svg>
  );
}

/** Vault — treasure chest with a bursting gold + sparkle. */
export function TreasureChestIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Lid — slightly lifted, with a curve so it reads as "open" */}
      <path
        d="M3 11 Q 3 6, 12 6 Q 21 6, 21 11 L 21 12 L 3 12 z"
        fill="currentColor"
        opacity={0.95}
      />
      {/* Lid band */}
      <rect x={3} y={10} width={18} height={1.4} fill="white" opacity={0.55} />
      {/* Body */}
      <rect x={3} y={12} width={18} height={8} rx={1.6} fill="currentColor" />
      {/* Mid horizontal plank line */}
      <rect x={3} y={15} width={18} height={1} fill="white" opacity={0.35} />
      {/* Lock plate */}
      <rect x={10.5} y={13.5} width={3} height={4} rx={0.6} fill="white" opacity={0.9} />
      <circle cx={12} cy={15} r={0.7} fill="currentColor" />
      <rect x={11.6} y={15.4} width={0.8} height={1.6} fill="currentColor" />
      {/* Two gold coins spilling out the top */}
      <circle cx={7} cy={9.2} r={1.4} fill="white" opacity={0.95} />
      <circle cx={17} cy={9} r={1.6} fill="white" opacity={0.95} />
      {/* Sparkle top-right */}
      <path
        d="M19.5 3 L 20 4.4 L 21.4 5 L 20 5.6 L 19.5 7 L 19 5.6 L 17.6 5 L 19 4.4 z"
        fill="currentColor"
        opacity={0.85}
      />
    </g>,
    size,
  );
}

/** Hanzi-dex — stack of cards with one peeking with a character mark. */
export function HanziDexIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Back card — rotated -6deg */}
      <rect
        x={4}
        y={5}
        width={13}
        height={16}
        rx={1.8}
        fill="currentColor"
        opacity={0.35}
        transform="rotate(-8 10.5 13)"
      />
      {/* Front card */}
      <rect x={6} y={4} width={13} height={16} rx={1.8} fill="currentColor" />
      {/* "Character" mark on front card — two horizontal strokes + a
          vertical for a generic hanzi feel without picking one */}
      <rect x={9}  y={8}  width={7} height={1.4} fill="white" opacity={0.95} />
      <rect x={9}  y={11.5} width={7} height={1.4} fill="white" opacity={0.95} />
      <rect x={12} y={8}  width={1.4} height={9} fill="white" opacity={0.95} />
    </g>,
    size,
  );
}

/** Tier & medals — medal disc with a ribbon hanging from a clasp. */
export function MedalIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Ribbon */}
      <path
        d="M7 2 L 10 11 L 7 14 z"
        fill="currentColor"
        opacity={0.85}
      />
      <path
        d="M17 2 L 14 11 L 17 14 z"
        fill="currentColor"
        opacity={0.85}
      />
      {/* Medal disc */}
      <circle cx={12} cy={16} r={5.5} fill="currentColor" />
      <circle cx={12} cy={16} r={3.6} fill="none" stroke="white" strokeWidth={0.8} opacity={0.7} />
      {/* Star inside */}
      <path
        d="M12 13.4 L 12.7 15.4 L 14.8 15.4 L 13.15 16.6 L 13.85 18.6 L 12 17.4 L 10.15 18.6 L 10.85 16.6 L 9.2 15.4 L 11.3 15.4 z"
        fill="white"
      />
    </g>,
    size,
  );
}

/** Settings — a chunky gear with a center hole. */
export function SettingsGearIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Gear teeth — 8 rectangles around a circle */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <rect
          key={deg}
          x={11}
          y={2.4}
          width={2}
          height={4.2}
          rx={0.6}
          fill="currentColor"
          transform={`rotate(${deg} 12 12)`}
        />
      ))}
      {/* Body */}
      <circle cx={12} cy={12} r={6.3} fill="currentColor" />
      {/* Center hole */}
      <circle cx={12} cy={12} r={2.4} fill="white" opacity={0.95} />
    </g>,
    size,
  );
}

/** Lens history — tiny camera with a lens and a flash dot. */
export function CameraIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Top bump (viewfinder) */}
      <rect x={9} y={5} width={6} height={2.4} rx={0.8} fill="currentColor" />
      {/* Body */}
      <rect x={3} y={7} width={18} height={13} rx={2} fill="currentColor" />
      {/* Big lens ring */}
      <circle cx={12} cy={14} r={4.4} fill="white" opacity={0.95} />
      <circle cx={12} cy={14} r={3} fill="currentColor" />
      <circle cx={12} cy={14} r={1.4} fill="white" opacity={0.85} />
      {/* Tiny shutter dot */}
      <circle cx={18} cy={9.5} r={0.9} fill="white" opacity={0.95} />
    </g>,
    size,
  );
}

/** Mistakes — a circular arrow "redo" badge over a slash. */
export function MistakesIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Circular "retry" arrow — three-quarter arc + arrowhead */}
      <path
        d="M12 4 a8 8 0 1 1 -5.66 2.34"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      {/* Arrowhead pointing back into the arc start */}
      <path
        d="M6.5 6.5 L 6.5 2.5 L 10.5 6.5 z"
        fill="currentColor"
      />
      {/* Exclamation mark in the centre — "you missed it" */}
      <rect x={11.2} y={9} width={1.6} height={4.4} rx={0.5} fill="currentColor" />
      <circle cx={12} cy={15.6} r={0.95} fill="currentColor" />
    </g>,
    size,
  );
}

/** About — book with a bookmark ribbon. */
export function AboutBookIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Cover back */}
      <path
        d="M4 4 Q 4 3, 5 3 L 18 3 Q 19 3, 19 4 L 19 20 Q 19 21, 18 21 L 5 21 Q 4 21, 4 20 z"
        fill="currentColor"
      />
      {/* Inner page */}
      <rect x={6} y={5.5} width={11} height={14} rx={0.8} fill="white" opacity={0.92} />
      {/* Page lines */}
      <rect x={7.5} y={8}  width={6} height={0.9} fill="currentColor" opacity={0.55} />
      <rect x={7.5} y={10} width={8} height={0.9} fill="currentColor" opacity={0.55} />
      <rect x={7.5} y={12} width={7} height={0.9} fill="currentColor" opacity={0.55} />
      {/* Bookmark ribbon */}
      <path
        d="M14 3 L 14 9 L 15.4 7.5 L 16.8 9 L 16.8 3 z"
        fill="white"
        opacity={0.95}
      />
    </g>,
    size,
  );
}
