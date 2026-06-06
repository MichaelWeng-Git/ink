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

/** Vault — wooden treasure chest with gold trim, lock, and spilling
 *  coins. Uses explicit colours (wood brown + gold) instead of
 *  currentColor so it reads as a real chest, not a monochrome silhouette.
 *  User: "那个宝箱应该是木头质感的棕色，旁边包裹着金色". */
export function TreasureChestIcon({ size = 26 }: IconProps) {
  const wood = "#7a4a2a";       // walnut brown
  const woodDark = "#5a3520";   // shadowed wood
  const woodLight = "#9b6238";  // highlighted wood plank
  const gold = "#e0b047";       // bright gold trim + coins
  const goldDark = "#a07a20";   // gold shadow
  return frame(
    <g stroke="none">
      {/* Lid — curved top so it reads as a domed chest */}
      <path
        d="M3 11 Q 3 6, 12 6 Q 21 6, 21 11 L 21 12 L 3 12 z"
        fill={wood}
      />
      {/* Lid grain — two faint lighter arcs for wood texture */}
      <path
        d="M5 9.5 Q 12 7.2, 19 9.5"
        fill="none"
        stroke={woodLight}
        strokeWidth={0.6}
        opacity={0.7}
      />
      {/* Gold top + bottom rim of the lid */}
      <rect x={2.6} y={11.6} width={18.8} height={1.1} fill={gold} />
      <rect x={2.6} y={5.6}  width={0}    height={0}   fill={gold} />
      {/* Body */}
      <rect x={3} y={12.6} width={18} height={7.4} rx={1.4} fill={wood} />
      {/* Body grain — mid plank line */}
      <rect x={3.4} y={16}   width={17.2} height={0.7} fill={woodLight} opacity={0.55} />
      {/* Gold corner brackets — front left + front right */}
      <path
        d="M3 12.6 L 3 14.4 L 4.4 14.4 L 4.4 12.6 z M 3 18.2 L 3 20 L 4.4 20 L 4.4 18.2 z"
        fill={gold}
      />
      <path
        d="M21 12.6 L 21 14.4 L 19.6 14.4 L 19.6 12.6 z M 21 18.2 L 21 20 L 19.6 20 L 19.6 18.2 z"
        fill={gold}
      />
      {/* Gold lock plate centre */}
      <rect x={10.5} y={13.6} width={3} height={4.2} rx={0.5} fill={gold} />
      <rect x={10.5} y={13.6} width={3} height={4.2} rx={0.5} fill="none" stroke={goldDark} strokeWidth={0.4} />
      {/* Keyhole */}
      <circle cx={12} cy={15.1} r={0.65} fill={woodDark} />
      <rect x={11.65} y={15.4} width={0.7} height={1.6} fill={woodDark} />
      {/* Two gold coins spilling out the top */}
      <circle cx={6.6} cy={9.2} r={1.55} fill={gold} />
      <circle cx={6.6} cy={9.2} r={1.55} fill="none" stroke={goldDark} strokeWidth={0.3} />
      <circle cx={17.4} cy={8.8} r={1.75} fill={gold} />
      <circle cx={17.4} cy={8.8} r={1.75} fill="none" stroke={goldDark} strokeWidth={0.3} />
      {/* Tiny ¥ stamp on the bigger coin so it reads as currency, not a button */}
      <path
        d="M16.5 8.2 L 17.4 8.7 L 18.3 8.2 M 16.5 9 L 18.3 9"
        stroke={goldDark}
        strokeWidth={0.4}
        strokeLinecap="round"
        fill="none"
      />
      {/* Sparkle top-right — picks up currentColor so the apricot-deep
          chip palette still tints SOMETHING in the icon */}
      <path
        d="M19.8 2.8 L 20.3 4.2 L 21.7 4.7 L 20.3 5.2 L 19.8 6.6 L 19.3 5.2 L 17.9 4.7 L 19.3 4.2 z"
        fill="currentColor"
        opacity={0.9}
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
