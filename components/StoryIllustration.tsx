// Inked, seal-style illustrations for stories. Single-color, calm, fits Ink brand.
// Each illustration is ~120x120 viewBox, scales to whatever you size it.

type Kind = "jar" | "crow" | "wolf" | "tortoise" | "horse";

export default function StoryIllustration({
  kind,
  size = 120,
  className = "text-cinnabar",
}: {
  kind: Kind;
  size?: number;
  className?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 120 120",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };
  switch (kind) {
    case "tortoise":
      return (
        <svg {...common}>
          {/* Shell */}
          <ellipse cx="60" cy="62" rx="32" ry="20" />
          <path d="M40 60 Q60 48 80 60" />
          <path d="M48 50 L48 74 M60 46 L60 78 M72 50 L72 74" opacity="0.6" />
          {/* Head */}
          <circle cx="92" cy="58" r="6" />
          <circle cx="93" cy="56" r="0.8" fill="currentColor" />
          {/* Legs */}
          <path d="M40 78 L36 86 M52 82 L52 90 M68 82 L68 90 M80 78 L84 86" />
          {/* Tail */}
          <path d="M28 64 L22 68" />
        </svg>
      );
    case "crow":
      return (
        <svg {...common}>
          {/* Bottle */}
          <path d="M48 88 L48 56 Q48 50 52 48 L52 40 L68 40 L68 48 Q72 50 72 56 L72 88 Z" />
          <line x1="48" y1="64" x2="72" y2="64" opacity="0.4" />
          {/* Water level */}
          <line x1="50" y1="76" x2="70" y2="76" strokeDasharray="2 3" opacity="0.6" />
          {/* Crow body — to the left, perched */}
          <ellipse cx="28" cy="44" rx="14" ry="10" />
          <circle cx="38" cy="36" r="7" />
          {/* Beak */}
          <path d="M44 34 L52 30 L44 36 Z" fill="currentColor" />
          {/* Eye */}
          <circle cx="40" cy="34" r="0.9" fill="white" />
          {/* Pebble being held / dropped */}
          <circle cx="50" cy="42" r="2" fill="currentColor" />
          {/* Wing detail */}
          <path d="M20 42 Q24 38 30 42" opacity="0.6" />
        </svg>
      );
    case "wolf":
      return (
        <svg {...common}>
          {/* Hill */}
          <path d="M10 96 Q40 70 60 80 Q80 70 110 96" />
          {/* Wolf head — top of hill, silhouette */}
          <path d="M52 64 L48 52 L54 56 L60 48 L66 56 L72 52 L68 64 Q60 70 52 64 Z" fill="currentColor" />
          {/* Wolf eyes */}
          <circle cx="56" cy="58" r="0.8" fill="white" />
          <circle cx="64" cy="58" r="0.8" fill="white" />
          {/* Sheep (small) */}
          <circle cx="30" cy="86" r="5" />
          <circle cx="32" cy="84" r="1.5" />
          <circle cx="42" cy="90" r="4" />
          {/* Speech burst */}
          <path d="M80 30 L86 26 L84 32 L90 32 L84 36 L86 42 L80 38 L74 42 L76 36 L70 32 L76 32 Z" opacity="0.6" />
        </svg>
      );
    case "tortoise":
      return null;
    case "horse":
      return (
        <svg {...common}>
          {/* Water lines */}
          <path d="M10 84 Q30 80 50 84 T90 84 T110 84" opacity="0.5" />
          <path d="M10 92 Q30 88 50 92 T90 92 T110 92" opacity="0.4" />
          {/* Horse body — small, in middle */}
          <ellipse cx="60" cy="60" rx="18" ry="10" />
          {/* Head + neck */}
          <path d="M76 56 Q84 50 86 38 L82 36 L80 50 Q72 54 78 58 Z" fill="currentColor" />
          {/* Mane */}
          <path d="M84 42 L88 36 M82 46 L86 42" />
          {/* Legs going into water */}
          <line x1="48" y1="68" x2="46" y2="82" />
          <line x1="56" y1="70" x2="54" y2="84" />
          <line x1="66" y1="70" x2="68" y2="84" />
          <line x1="72" y1="68" x2="76" y2="82" />
          {/* Tail */}
          <path d="M42 58 Q34 56 30 62" />
          {/* Eye */}
          <circle cx="82" cy="42" r="0.8" fill="white" />
        </svg>
      );
    case "jar":
      return (
        <svg {...common}>
          <path d="M40 96 L36 56 Q36 40 60 40 Q84 40 84 56 L80 96 Z" />
          <ellipse cx="60" cy="40" rx="22" ry="6" />
          <path d="M48 70 Q56 68 64 72 Q72 70 76 76" opacity="0.6" />
        </svg>
      );
    default:
      return null;
  }
}
