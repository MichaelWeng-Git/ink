/**
 * Bespoke cartoon SVG glyphs for the /profile tiles. User: "make it
 * carton" — the previous set leaned too utility/icon-pack. This pass
 * gives every glyph:
 *   - Chunkier proportions (fewer/thicker shapes)
 *   - Rounded ends and softer corners
 *   - At least one "face" or personality moment per icon (eyes,
 *     mouth, smile, tilt, peeking ribbon) so each tile feels alive
 *   - Slight off-axis tilts for character
 *
 * 24-unit viewBox to match the existing OptionTile chip sizing. All
 * shapes use currentColor for body + explicit white for highlights
 * so they paint cleanly inside the apricot/cinnabar/sky/plum/jade
 * tinted chips.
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

/** Vault — wooden chest, multicolour (wood + gold) cartoon. */
export function TreasureChestIcon({ size = 26 }: IconProps) {
  const wood = "#7a4a2a";
  const woodLight = "#9b6238";
  const gold = "#e0b047";
  const goldDark = "#a07a20";
  return frame(
    <g stroke="none">
      {/* Lid — domed, cartoonish bulge */}
      <path
        d="M3 11 Q 3 5, 12 5 Q 21 5, 21 11 L 21 12 L 3 12 z"
        fill={wood}
      />
      {/* Lid grain — single fat arc */}
      <path
        d="M5 9 Q 12 6.5, 19 9"
        fill="none"
        stroke={woodLight}
        strokeWidth={0.8}
        strokeLinecap="round"
        opacity={0.85}
      />
      {/* Gold rim */}
      <rect x={2.4} y={11.5} width={19.2} height={1.3} rx={0.4} fill={gold} />
      {/* Body */}
      <rect x={3} y={12.6} width={18} height={7.4} rx={1.8} fill={wood} />
      {/* Big gold corner brackets (chunkier than before) */}
      <path d="M3 12.6 L 3 15 L 5 15 L 5 12.6 z M 3 17.6 L 3 20 L 5 20 L 5 17.6 z" fill={gold} />
      <path d="M21 12.6 L 21 15 L 19 15 L 19 12.6 z M 21 17.6 L 21 20 L 19 20 L 19 17.6 z" fill={gold} />
      {/* Lock plate — bigger, cartoony */}
      <rect x={10} y={13.4} width={4} height={4.6} rx={0.8} fill={gold} />
      <rect x={10} y={13.4} width={4} height={4.6} rx={0.8} fill="none" stroke={goldDark} strokeWidth={0.4} />
      <circle cx={12} cy={15.2} r={0.85} fill={goldDark} />
      <rect x={11.55} y={15.6} width={0.9} height={1.7} rx={0.45} fill={goldDark} />
      {/* Two big plump coins */}
      <circle cx={6.4} cy={9} r={1.9} fill={gold} stroke={goldDark} strokeWidth={0.4} />
      <circle cx={17.6} cy={8.6} r={2.1} fill={gold} stroke={goldDark} strokeWidth={0.4} />
      <path d="M16.5 7.8 L 17.6 8.5 L 18.7 7.8 M 16.4 8.8 L 18.8 8.8" stroke={goldDark} strokeWidth={0.5} strokeLinecap="round" fill="none" />
      {/* Sparkle */}
      <path
        d="M20 2.6 L 20.5 4 L 21.9 4.5 L 20.5 5 L 20 6.4 L 19.5 5 L 18.1 4.5 L 19.5 4 z"
        fill="currentColor"
        opacity={0.95}
      />
    </g>,
    size,
  );
}

/** Hanzi-dex — chunky tilted stack of cards, top one with a hand-drawn
 *  hanzi-feel mark. */
export function HanziDexIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Back card — heavily tilted, opaque-ish */}
      <rect
        x={5}
        y={6}
        width={12}
        height={14}
        rx={2.4}
        fill="currentColor"
        opacity={0.4}
        transform="rotate(-12 11 13)"
      />
      {/* Front card — soft tilt, bold rounded corners */}
      <rect
        x={6.5}
        y={5}
        width={13}
        height={15}
        rx={2.6}
        fill="currentColor"
        transform="rotate(4 13 12.5)"
      />
      {/* Hand-drawn character "干" lookalike — three confident strokes */}
      <g transform="rotate(4 13 12.5)">
        <rect x={9.5}  y={8}    width={7}   height={1.6} rx={0.8} fill="white" />
        <rect x={9.5}  y={12}   width={7}   height={1.6} rx={0.8} fill="white" />
        <rect x={12.2} y={8}    width={1.6} height={9}   rx={0.8} fill="white" />
      </g>
    </g>,
    size,
  );
}

/** Medal — round disc with chunky ribbon tails + a big smiling star. */
export function MedalIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Ribbon — two thick flowing tails, slightly curled */}
      <path d="M6 2 Q 8 4, 11 11 L 7 12 z" fill="currentColor" opacity={0.85} />
      <path d="M18 2 Q 16 4, 13 11 L 17 12 z" fill="currentColor" opacity={0.85} />
      {/* Disc — chunky */}
      <circle cx={12} cy={16} r={6} fill="currentColor" />
      <circle cx={12} cy={16} r={4.2} fill="none" stroke="white" strokeWidth={1} opacity={0.85} />
      {/* Star — fat */}
      <path
        d="M12 12.6 L 13.1 15.2 L 15.9 15.4 L 13.7 17.2 L 14.4 19.9 L 12 18.4 L 9.6 19.9 L 10.3 17.2 L 8.1 15.4 L 10.9 15.2 z"
        fill="white"
      />
      {/* Tiny face on the star — two dot eyes + a smile, hidden small */}
      <circle cx={11.2} cy={16.2} r={0.35} fill="currentColor" />
      <circle cx={12.8} cy={16.2} r={0.35} fill="currentColor" />
      <path d="M11.3 17 Q 12 17.5, 12.7 17" stroke="currentColor" strokeWidth={0.5} fill="none" strokeLinecap="round" />
    </g>,
    size,
  );
}

/** Settings — chunky cartoon gear with a face. 6 fat teeth (not 8 thin
 *  ones), big center hole + two little dot eyes peeking through. */
export function SettingsGearIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      <g transform="rotate(-6 12 12)">
        {/* 6 thick rounded teeth */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <rect
            key={deg}
            x={10}
            y={1.8}
            width={4}
            height={5}
            rx={1.6}
            fill="currentColor"
            transform={`rotate(${deg} 12 12)`}
          />
        ))}
        {/* Chunky body */}
        <circle cx={12} cy={12} r={6.8} fill="currentColor" />
        {/* Inner ring "face area" — lighter so eyes contrast */}
        <circle cx={12} cy={12} r={4.6} fill="white" opacity={0.95} />
        {/* Two little dot eyes peeking from the center */}
        <circle cx={10}  cy={11.3} r={1.05} fill="currentColor" />
        <circle cx={14}  cy={11.3} r={1.05} fill="currentColor" />
        {/* Light glints on the eyes — gives it that cartoon "alive" pop */}
        <circle cx={10.3} cy={10.95} r={0.32} fill="white" />
        <circle cx={14.3} cy={10.95} r={0.32} fill="white" />
        {/* Tiny smile */}
        <path
          d="M10.5 13.6 Q 12 14.8, 13.5 13.6"
          stroke="currentColor"
          strokeWidth={0.9}
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </g>,
    size,
  );
}

/** Lens — fat round camera with one big lens "eye" + a flash dot. */
export function CameraIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Viewfinder bump */}
      <rect x={8.5} y={4.5} width={7} height={2.8} rx={1.2} fill="currentColor" />
      {/* Plump body — softer rounded rectangle */}
      <rect x={2.6} y={6.8} width={18.8} height={13.5} rx={3} fill="currentColor" />
      {/* Big lens — bold ring with a face-like reflection */}
      <circle cx={12} cy={14} r={4.8} fill="white" opacity={0.95} />
      <circle cx={12} cy={14} r={3.4} fill="currentColor" />
      <circle cx={12} cy={14} r={1.8} fill="white" opacity={0.92} />
      {/* Big shine glint top-left — cartoon "eye" */}
      <circle cx={10.7} cy={12.7} r={0.95} fill="white" />
      {/* Flash dot — bigger, chunkier */}
      <circle cx={18.2} cy={9.5} r={1.1} fill="white" opacity={0.95} />
    </g>,
    size,
  );
}

/** Mistakes — round eraser with a wink, sitting on its base. */
export function MistakesIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Eraser body */}
      <rect x={4.5} y={6} width={15} height={11.5} rx={3} fill="currentColor" />
      {/* Top band — lighter cap */}
      <rect x={4.5} y={6} width={15} height={4} rx={3} fill="white" opacity={0.4} />
      {/* Closed-eye line (winking eraser) */}
      <path
        d="M8.5 14 Q 10 13, 11.5 14"
        stroke="white"
        strokeWidth={1.4}
        strokeLinecap="round"
        fill="none"
      />
      {/* Open eye (winking the other way) */}
      <circle cx={15} cy={13.7} r={1.4} fill="white" />
      <circle cx={15.2} cy={13.7} r={0.7} fill="currentColor" />
      {/* Smushy little "oops" mouth */}
      <path
        d="M10 17 Q 12 16, 14 17"
        stroke="white"
        strokeWidth={1.2}
        strokeLinecap="round"
        fill="none"
      />
      {/* Eraser shavings underneath — three little curls */}
      <path d="M5 19.5 Q 6 19, 7 19.5" stroke="currentColor" strokeWidth={1} strokeLinecap="round" fill="none" />
      <path d="M9 20    Q 10 19.5, 11 20" stroke="currentColor" strokeWidth={1} strokeLinecap="round" fill="none" />
      <path d="M14 20   Q 15 19.5, 16 20" stroke="currentColor" strokeWidth={1} strokeLinecap="round" fill="none" />
    </g>,
    size,
  );
}

/** About — open book with two big bobbing characters peeking out. */
export function AboutBookIcon({ size = 26 }: IconProps) {
  return frame(
    <g stroke="none">
      {/* Book — covers slightly fanned */}
      <path d="M3 6 Q 3 4.6, 4.3 4.6 L 11.5 4.6 L 11.5 19 L 4.3 19 Q 3 19, 3 17.6 z" fill="currentColor" />
      <path d="M21 6 Q 21 4.6, 19.7 4.6 L 12.5 4.6 L 12.5 19 L 19.7 19 Q 21 19, 21 17.6 z" fill="currentColor" />
      {/* Page lines on each leaf */}
      <rect x={5} y={8} width={5} height={0.9} rx={0.4} fill="white" opacity={0.85} />
      <rect x={5} y={10.5} width={5} height={0.9} rx={0.4} fill="white" opacity={0.85} />
      <rect x={5} y={13} width={4} height={0.9} rx={0.4} fill="white" opacity={0.85} />
      <rect x={14} y={8} width={5} height={0.9} rx={0.4} fill="white" opacity={0.85} />
      <rect x={14} y={10.5} width={5} height={0.9} rx={0.4} fill="white" opacity={0.85} />
      <rect x={14} y={13} width={4} height={0.9} rx={0.4} fill="white" opacity={0.85} />
      {/* Centre spine — the "smile" of the book */}
      <rect x={11.5} y={4.6} width={1} height={14.4} fill="currentColor" />
      {/* Big cartoon bookmark ribbon flopping out */}
      <path
        d="M14 4.6 L 14 11 L 15.5 9.5 L 17 11 L 17 4.6 z"
        fill="white"
        opacity={0.95}
      />
      {/* Tiny eyes peeking from the top edge of the spine — gives the
          book a face. */}
      <circle cx={9} cy={6} r={0.6} fill="white" />
      <circle cx={15} cy={6} r={0.6} fill="white" />
    </g>,
    size,
  );
}
