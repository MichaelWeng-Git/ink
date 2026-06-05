// Decorative SVG motifs — brush stroke, ink dot cluster, seal frame.
// Drop in anywhere as visual rhythm.

export function BrushStroke({
  className = "text-cinnabar/40",
  width = 120,
  height = 14,
}: {
  className?: string;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      viewBox="0 0 120 14"
      width={width}
      height={height}
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M2 7c10-3 22-5 38-5s32 1 50 3c10 1 18 2 28 4-12 0-22-1-32-1-22-1-44 0-66 2-6 1-12 1-18 2 0-2 0-3 0-5z" />
    </svg>
  );
}

export function InkDots({
  className = "text-foreground/30",
  size = 60,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 60 60"
      width={size}
      height={size}
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <circle cx="12" cy="14" r="3.2" />
      <circle cx="28" cy="22" r="2.2" />
      <circle cx="42" cy="12" r="2.6" />
      <circle cx="48" cy="32" r="3.4" />
      <circle cx="22" cy="40" r="1.8" />
      <circle cx="38" cy="48" r="2.4" />
    </svg>
  );
}

export function Seal({
  text,
  className = "text-cinnabar",
  size = 60,
}: {
  text: string;
  className?: string;
  size?: number;
}) {
  return (
    <div
      className={`relative inline-grid place-items-center font-hanzi font-semibold ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.5 }}
    >
      <svg
        viewBox="0 0 60 60"
        className="absolute inset-0 w-full h-full"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        aria-hidden
      >
        <rect x="3" y="3" width="54" height="54" rx="6" />
        <rect x="7" y="7" width="46" height="46" rx="3" opacity="0.4" />
      </svg>
      <span className="relative">{text}</span>
    </div>
  );
}
