/**
 * Six SVG covers for /game cards. Each is a tiny scene starring InkBuddy —
 * the brand ink-dot mascot — in a different role: duelist, sunbather,
 * partygoer, dragon-tamer, detective, calligrapher.
 *
 * Everything renders in semi-transparent white over the GameCard's color
 * gradient so the tint shows through. Shapes are bold, asymmetric, and a
 * little wonky — the goal is fun, not technical illustration.
 */

const W = "rgba(255,255,255,0.95)";
const W_SOFT = "rgba(255,255,255,0.55)";
const W_FAINT = "rgba(255,255,255,0.22)";
const INK = "rgba(20,20,30,0.78)";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 200 160"
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 w-full h-full"
      aria-hidden
    >
      {children}
    </svg>
  );
}

/** The mascot — ink-blob body, two big eyes, optional smile / wink / sweat */
function Buddy({
  x,
  y,
  scale = 1,
  rotate = 0,
  mood = "smile",
  flip = false,
}: {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  mood?: "smile" | "wink" | "sweat" | "blush" | "open" | "wow";
  flip?: boolean;
}) {
  // Buddy authored at 80×96, anchored center
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) rotate(${rotate}) translate(-40 -48)`}
    >
      {/* Body */}
      <path
        d="M40 8 C58 8 70 18 74 32 C78 46 76 60 70 70 C64 80 54 86 44 86 C32 86 20 80 14 70 C8 60 6 46 10 32 C14 18 22 8 40 8 Z"
        fill={W}
      />
      {/* Cheeks */}
      {(mood === "smile" || mood === "blush") && (
        <>
          <ellipse cx="22" cy="52" rx="4.5" ry="2.8" fill="rgba(255,160,140,0.7)" />
          <ellipse cx="58" cy="52" rx="4.5" ry="2.8" fill="rgba(255,160,140,0.7)" />
        </>
      )}
      {/* Eyes */}
      {mood === "wink" ? (
        <>
          <path
            d="M26 42 q 4 -4 8 0"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="52" cy="44" r="3.2" fill={INK} />
        </>
      ) : mood === "wow" ? (
        <>
          <ellipse cx="30" cy="44" rx="3.4" ry="4" fill={INK} />
          <ellipse cx="52" cy="44" rx="3.4" ry="4" fill={INK} />
          <circle cx="29" cy="42.5" r="1" fill={W} />
          <circle cx="51" cy="42.5" r="1" fill={W} />
        </>
      ) : (
        <>
          <circle cx="30" cy="44" r="3" fill={INK} />
          <circle cx="52" cy="44" r="3" fill={INK} />
          <circle cx="29" cy="43" r="0.8" fill={W} />
          <circle cx="51" cy="43" r="0.8" fill={W} />
        </>
      )}
      {/* Mouth */}
      {mood === "open" ? (
        <ellipse cx="41" cy="60" rx="5" ry="3.5" fill={INK} />
      ) : mood === "wow" ? (
        <circle cx="41" cy="60" r="3.5" fill={INK} />
      ) : (
        <path
          d="M33 58 q 8 6 16 0"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {/* Sweat drop */}
      {mood === "sweat" && (
        <path
          d="M70 32 q -2 4 0 6 q 2 -2 0 -6 Z"
          fill="rgba(140,200,255,0.9)"
        />
      )}
    </g>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */
/* 1. RANKED DUEL — two buddies face off with cards, lightning VS between   */
/* ──────────────────────────────────────────────────────────────────────── */
export function RankedDuelCover() {
  return (
    <Frame>
      {/* Action lines radiating from the center */}
      <g stroke={W_FAINT} strokeWidth="2" strokeLinecap="round">
        <line x1="100" y1="14" x2="100" y2="32" />
        <line x1="40" y1="40" x2="55" y2="52" />
        <line x1="160" y1="40" x2="145" y2="52" />
        <line x1="100" y1="146" x2="100" y2="130" />
        <line x1="40" y1="120" x2="55" y2="108" />
        <line x1="160" y1="120" x2="145" y2="108" />
      </g>

      {/* Left card behind buddy */}
      <g transform="translate(46 88) rotate(-14)">
        <rect x="-16" y="-22" width="32" height="44" rx="4" fill={W_SOFT} />
      </g>
      {/* Right card behind buddy */}
      <g transform="translate(154 88) rotate(14)">
        <rect x="-16" y="-22" width="32" height="44" rx="4" fill={W_SOFT} />
      </g>

      {/* Left buddy — determined */}
      <Buddy x={50} y={80} scale={0.6} rotate={-6} mood="open" />
      {/* Right buddy — also fierce */}
      <Buddy x={150} y={80} scale={0.6} rotate={6} mood="open" flip />

      {/* VS lightning bolt in the middle */}
      <g transform="translate(100 80)">
        <path
          d="M -6 -16 L 4 -4 L -2 -2 L 6 16 L -4 4 L 2 2 Z"
          fill="#FFE066"
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>

      {/* Sparkles */}
      <g fill="#FFE066">
        <circle cx="30" cy="56" r="2" />
        <circle cx="170" cy="56" r="2" />
        <circle cx="74" cy="40" r="1.4" />
        <circle cx="126" cy="40" r="1.4" />
      </g>
    </Frame>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */
/* 2. DAILY CHALLENGE — buddy in sunglasses under a giant smiling sun       */
/* ──────────────────────────────────────────────────────────────────────── */
export function DailyChallengeCover() {
  return (
    <Frame>
      {/* Sun rays */}
      <g stroke={W} strokeWidth="3" strokeLinecap="round">
        <line x1="140" y1="14" x2="140" y2="22" />
        <line x1="170" y1="22" x2="164" y2="30" />
        <line x1="184" y1="46" x2="176" y2="48" />
        <line x1="106" y1="22" x2="112" y2="30" />
        <line x1="96" y1="46" x2="104" y2="48" />
        <line x1="170" y1="70" x2="164" y2="62" />
        <line x1="110" y1="70" x2="116" y2="62" />
      </g>

      {/* Big sun */}
      <circle cx="140" cy="46" r="22" fill={W} />
      {/* Sun face */}
      <circle cx="134" cy="44" r="2" fill={INK} />
      <circle cx="146" cy="44" r="2" fill={INK} />
      <path
        d="M 132 52 q 8 5 16 0"
        stroke={INK}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Cloud */}
      <g fill={W_SOFT}>
        <ellipse cx="48" cy="42" rx="18" ry="7" />
        <circle cx="40" cy="38" r="6" />
        <circle cx="54" cy="36" r="7" />
      </g>

      {/* Ground horizon */}
      <path
        d="M 0 134 L 200 134 L 200 160 L 0 160 Z"
        fill={W_SOFT}
      />

      {/* Buddy with sunglasses, waving */}
      <Buddy x={70} y={112} scale={0.55} mood="smile" />
      {/* Sunglasses on top of buddy face */}
      <g transform="translate(70 110) scale(0.55)">
        <rect
          x="-22"
          y="-12"
          width="20"
          height="11"
          rx="2"
          fill={INK}
        />
        <rect
          x="2"
          y="-12"
          width="20"
          height="11"
          rx="2"
          fill={INK}
        />
        <line
          x1="-2"
          y1="-7"
          x2="2"
          y2="-7"
          stroke={INK}
          strokeWidth="2"
        />
      </g>

      {/* "DAY" badge */}
      <g transform="translate(38 96)">
        <rect
          x="-14"
          y="-9"
          width="28"
          height="18"
          rx="9"
          fill="#FFE066"
          stroke={INK}
          strokeWidth="1.5"
        />
        <text
          y="3"
          textAnchor="middle"
          fontFamily="ui-sans-serif, system-ui"
          fontSize="9"
          fontWeight="800"
          fill={INK}
        >
          DAILY
        </text>
      </g>
    </Frame>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */
/* 3. MULTIPLAYER — four buddies around a table with cards flying           */
/* ──────────────────────────────────────────────────────────────────────── */
export function MultiplayerCover() {
  return (
    <Frame>
      {/* Table */}
      <ellipse cx="100" cy="92" rx="62" ry="20" fill={W_SOFT} />
      <ellipse
        cx="100"
        cy="92"
        rx="62"
        ry="20"
        fill="none"
        stroke={W}
        strokeWidth="2"
      />

      {/* Cards on the table — overlapping, tilted */}
      <g transform="translate(90 90)">
        <rect
          x="-12"
          y="-16"
          width="24"
          height="32"
          rx="3"
          fill={W}
          transform="rotate(-12)"
        />
        <rect
          x="-12"
          y="-16"
          width="24"
          height="32"
          rx="3"
          fill={W}
          transform="rotate(8)"
        />
      </g>

      {/* A flying card mid-air */}
      <g transform="translate(132 56) rotate(28)">
        <rect
          x="-10"
          y="-13"
          width="20"
          height="26"
          rx="2.5"
          fill={W}
          stroke={INK}
          strokeWidth="1.5"
        />
        <text
          textAnchor="middle"
          y="3"
          fontSize="11"
          fontWeight="700"
          fontFamily="serif"
          fill={INK}
        >
          牌
        </text>
      </g>

      {/* 4 buddies — top-left, top-right, bottom-left, bottom-right */}
      <Buddy x={40} y={44} scale={0.4} mood="smile" rotate={-4} />
      <Buddy x={160} y={44} scale={0.4} mood="wink" rotate={6} />
      <Buddy x={36} y={128} scale={0.4} mood="wow" />
      <Buddy x={164} y={128} scale={0.4} mood="open" />

      {/* Sparkles */}
      <g fill="#FFE066">
        <circle cx="100" cy="34" r="2" />
        <circle cx="148" cy="100" r="1.5" />
        <circle cx="56" cy="100" r="1.5" />
      </g>
    </Frame>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */
/* 4. WORD DRAGON — buddy riding a chubby, cute dragon                      */
/* ──────────────────────────────────────────────────────────────────────── */
export function WordDragonCover() {
  return (
    <Frame>
      {/* Cloud puffs behind */}
      <g fill={W_FAINT}>
        <circle cx="34" cy="42" r="7" />
        <circle cx="46" cy="36" r="5" />
        <circle cx="160" cy="120" r="6" />
        <circle cx="170" cy="116" r="4" />
      </g>

      {/* Dragon body — big chunky S-curve */}
      <path
        d="M 24 110 C 50 70, 90 70, 110 100 S 168 130, 184 86"
        fill="none"
        stroke={W}
        strokeWidth="22"
        strokeLinecap="round"
      />

      {/* Belly highlight */}
      <path
        d="M 24 110 C 50 70, 90 70, 110 100 S 168 130, 184 86"
        fill="none"
        stroke="rgba(255,210,140,0.85)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray="3 8"
      />

      {/* Dragon head at the right tip */}
      <g transform="translate(184 86)">
        <circle r="14" fill={W} />
        {/* Big eye */}
        <circle cx="3" cy="-2" r="3.5" fill={INK} />
        <circle cx="3.6" cy="-2.8" r="1.2" fill={W} />
        {/* Smile */}
        <path
          d="M -3 6 q 6 4 12 0"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
        {/* Two horns */}
        <path d="M -6 -10 L -10 -18 L -2 -12 Z" fill={W} />
        <path d="M 4 -12 L 0 -20 L 8 -14 Z" fill={W} />
        {/* Whisker */}
        <path
          d="M 12 4 q 8 -2 12 4"
          fill="none"
          stroke={W}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Buddy riding on top of the curve */}
      <Buddy x={92} y={62} scale={0.38} mood="wow" />

      {/* Tail flick — little arrow at start */}
      <path
        d="M 24 110 q -8 4 -12 2"
        fill="none"
        stroke={W}
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Sparkles trailing */}
      <g fill="#FFE066">
        <circle cx="40" cy="90" r="1.8" />
        <circle cx="70" cy="78" r="1.3" />
      </g>
    </Frame>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */
/* 5. TONE SLEUTH — buddy detective with fedora + magnifying glass          */
/* ──────────────────────────────────────────────────────────────────────── */
export function ToneSleuthCover() {
  return (
    <Frame>
      {/* Scattered clue characters */}
      <g fill={W_FAINT} fontFamily="serif" fontWeight="700">
        <text x="30" y="36" fontSize="14">
          mā
        </text>
        <text x="158" y="36" fontSize="12">
          má
        </text>
        <text x="150" y="138" fontSize="14">
          mà
        </text>
        <text x="34" y="138" fontSize="14">
          mǎ
        </text>
      </g>

      {/* Question marks floating */}
      <g fill={W_SOFT} fontFamily="serif" fontWeight="800">
        <text x="22" y="76" fontSize="22">
          ?
        </text>
        <text x="170" y="80" fontSize="18">
          ?
        </text>
      </g>

      {/* Detective buddy in center-left */}
      <Buddy x={74} y={86} scale={0.55} mood="smile" />
      {/* Fedora on top of buddy */}
      <g transform="translate(74 70)">
        <ellipse cx="0" cy="0" rx="22" ry="3.5" fill={INK} />
        <path
          d="M -12 -1 L -10 -10 Q 0 -16 10 -10 L 12 -1 Z"
          fill={INK}
        />
        <rect x="-12" y="-3" width="24" height="2" fill="#CC4444" />
      </g>

      {/* Magnifying glass — held in front of buddy */}
      <g transform="translate(126 84)">
        <circle r="22" fill="rgba(255,255,255,0.18)" stroke={W} strokeWidth="4" />
        <path
          d="M -14 -8 a 18 18 0 0 1 12 -12"
          fill="none"
          stroke={W}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          textAnchor="middle"
          y="5"
          fontFamily="serif"
          fontSize="18"
          fontWeight="700"
          fill={W}
        >
          mǎ
        </text>
        {/* Handle */}
        <line
          x1="16"
          y1="16"
          x2="34"
          y2="34"
          stroke={W}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
    </Frame>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */
/* 6. IDIOM FILL — buddy with a giant brush filling in the missing slip     */
/* ──────────────────────────────────────────────────────────────────────── */
export function IdiomFillCover() {
  return (
    <Frame>
      {/* Bamboo slips in a row — but tilted "windswept" */}
      <g transform="translate(0 6)">
        {([
          { x: 56, char: "成", rot: -4 },
          { x: 88, char: "语", rot: 2 },
          { x: 122, char: "", rot: -2 },
          { x: 154, char: "空", rot: 4 },
        ] as const).map((s, i) => (
          <g key={i} transform={`translate(${s.x} 84) rotate(${s.rot})`}>
            <rect
              x="-11"
              y="-36"
              width="22"
              height="72"
              rx="3"
              fill={s.char ? W : "rgba(255,255,255,0.32)"}
              stroke={W}
              strokeWidth={s.char ? 0 : 2}
              strokeDasharray={s.char ? "0" : "3 3"}
            />
            <circle cx="0" cy="-28" r="1.6" fill="rgba(0,0,0,0.35)" />
            {s.char ? (
              <text
                y="6"
                textAnchor="middle"
                fontFamily="serif"
                fontSize="20"
                fontWeight="700"
                fill={INK}
              >
                {s.char}
              </text>
            ) : (
              <text
                y="6"
                textAnchor="middle"
                fontFamily="serif"
                fontSize="22"
                fontWeight="800"
                fill={W}
              >
                ?
              </text>
            )}
          </g>
        ))}
      </g>

      {/* Buddy bottom-left holding a giant brush */}
      <Buddy x={38} y={124} scale={0.5} mood="wink" />

      {/* Giant brush — diagonal, dripping ink */}
      <g transform="translate(72 116) rotate(-30)">
        {/* Handle */}
        <rect x="-2" y="-46" width="6" height="38" rx="2" fill="#8B5A2B" />
        {/* Ferrule */}
        <rect x="-3" y="-12" width="8" height="4" rx="1" fill="#FFE066" />
        {/* Brush tip */}
        <path
          d="M -5 -8 Q 0 6 5 -8 Q 0 -2 -5 -8 Z"
          fill={INK}
        />
        {/* Ink drop */}
        <circle cx="0" cy="10" r="2.5" fill={INK} />
      </g>

      {/* Ink splat near blank slip */}
      <g fill={INK} opacity="0.7">
        <circle cx="118" cy="120" r="3" />
        <circle cx="124" cy="124" r="1.5" />
        <circle cx="112" cy="124" r="1.2" />
      </g>

      {/* Sparkle/aha indicator */}
      <g fill="#FFE066">
        <circle cx="140" cy="36" r="2" />
        <circle cx="148" cy="42" r="1.3" />
      </g>
    </Frame>
  );
}
