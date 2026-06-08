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

/** Vault — wooden treasure chest. User: "宝箱你就做成中间是木头质感
 *  的棕色，旁边是金色的边框". Redesigned to be visually OBVIOUS:
 *  brown wood center dominates the silhouette, fat gold bands run
 *  around the perimeter, big gold padlock dead center. Dropped the
 *  earlier sparkles / loose coins — they competed with the chest
 *  shape and made the icon read as "general treasure scatter"
 *  instead of "a chest". */
export function TreasureChestIcon({ size = 26 }: IconProps) {
  const wood = "#8b5a2b";       // mid-brown, reads as wood at small sizes
  const woodDark = "#5e3a18";   // shadow / plank seam
  const gold = "#e6b73d";       // bright gold trim
  const goldDark = "#9b7416";   // gold shadow + lock detail
  return frame(
    <g stroke="none">
      {/* Lid — slightly domed brown rectangle. Sized so the body and
          lid together fill the icon center, leaving the gold trim to
          ride the outer edges. */}
      <path
        d="M3 8 Q 3 4.5, 6 4.5 L 18 4.5 Q 21 4.5, 21 8 L 21 10 L 3 10 z"
        fill={wood}
      />
      {/* Wood plank seam across the lid */}
      <path
        d="M3.6 7 L 20.4 7"
        stroke={woodDark}
        strokeWidth={0.45}
        strokeLinecap="round"
        opacity={0.55}
      />
      {/* Body — main brown rectangle */}
      <rect x={3} y={10} width={18} height={10} rx={1.2} fill={wood} />
      {/* Horizontal plank seam across the body */}
      <line
        x1={3.6} x2={20.4} y1={15} y2={15}
        stroke={woodDark} strokeWidth={0.45} opacity={0.55}
      />

      {/* Gold trim — top band (where lid meets body) */}
      <rect x={2.5} y={9.6} width={19} height={1.2} rx={0.3} fill={gold} />
      {/* Gold trim — bottom band */}
      <rect x={2.5} y={19} width={19} height={1.4} rx={0.3} fill={gold} />
      {/* Gold trim — left vertical strap */}
      <rect x={2.5} y={4.5} width={1.3} height={16} rx={0.3} fill={gold} />
      {/* Gold trim — right vertical strap */}
      <rect x={20.2} y={4.5} width={1.3} height={16} rx={0.3} fill={gold} />

      {/* Big gold padlock in the dead center — reads instantly as
          "chest with lock" even at 22px. */}
      <rect x={9.5} y={12.2} width={5} height={5.6} rx={0.9} fill={gold} />
      <rect
        x={9.5} y={12.2} width={5} height={5.6} rx={0.9}
        fill="none" stroke={goldDark} strokeWidth={0.4}
      />
      {/* Keyhole — circle + tail */}
      <circle cx={12} cy={14.2} r={0.75} fill={goldDark} />
      <rect x={11.6} y={14.6} width={0.8} height={1.8} rx={0.4} fill={goldDark} />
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

/** Medal — gold disc with a "1st place" pleated ribbon. User feedback:
 *  "奖牌看着像那种怪兽有犄角一样". Root cause was the two thick triangular
 *  ribbon "tails" that fanned UPWARD from the disc — at small sizes they
 *  read as horns/antlers, not ribbons. New design hangs a single pleated
 *  ribbon ABOVE the disc (the way real 1st-place medals look), then puts
 *  a clean star inside. No more face-on-the-star — three nested decorations
 *  inside one circle was the busy chrome that made the icon hard to parse. */
export function MedalIcon({ size = 26 }: IconProps) {
  const gold = "#e6b73d";
  const goldDark = "#9b7416";
  const ribbon = "#c0432e";       // cinnabar red — the classic medal ribbon
  const ribbonDark = "#7a2a1c";
  return frame(
    <g stroke="none">
      {/* Ribbon — pleated band hanging straight down above the disc.
          Two outer trapezoids form the V-cut hem at the top, a center
          rectangle gives the pleat. Reads instantly as "medal ribbon". */}
      <path
        d="M6 2 L 12 5 L 12 11 L 8.5 11 z"
        fill={ribbon}
      />
      <path
        d="M18 2 L 12 5 L 12 11 L 15.5 11 z"
        fill={ribbon}
      />
      {/* Center pleat shadow — small darker stripe down the middle */}
      <rect x={11.6} y={5} width={0.8} height={6} fill={ribbonDark} opacity={0.55} />

      {/* Disc — chunky gold circle, slightly overlapping ribbon bottom */}
      <circle cx={12} cy={16} r={6} fill={gold} />
      {/* Inner ring — subtle bevel */}
      <circle
        cx={12} cy={16} r={4.4}
        fill="none" stroke={goldDark} strokeWidth={0.6} opacity={0.6}
      />

      {/* Star inside — single clean shape, no face. Fills the disc center. */}
      <path
        d="M12 12.4 L 13.2 14.9 L 16 15.3 L 14 17.3 L 14.5 20 L 12 18.7 L 9.5 20 L 10 17.3 L 8 15.3 L 10.8 14.9 z"
        fill={goldDark}
      />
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
