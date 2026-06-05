"use client";

// Decorative one-shot animation: scattered ink dots that pop in and fade out.
// Mount with a key to retrigger.

export default function InkSplash({
  className = "",
}: {
  className?: string;
}) {
  // Random-ish but deterministic per-render dots
  const dots = [
    { x: 18, y: 22, size: 10, delay: 0, color: "var(--cinnabar)" },
    { x: 78, y: 28, size: 8, delay: 80, color: "var(--apricot)" },
    { x: 30, y: 70, size: 6, delay: 140, color: "var(--jade)" },
    { x: 70, y: 80, size: 12, delay: 60, color: "var(--cinnabar)" },
    { x: 50, y: 14, size: 5, delay: 200, color: "var(--sky)" },
    { x: 90, y: 60, size: 7, delay: 130, color: "var(--jade)" },
    { x: 12, y: 52, size: 6, delay: 100, color: "var(--apricot)" },
    { x: 60, y: 88, size: 9, delay: 30, color: "var(--cinnabar)" },
  ];
  return (
    <div
      aria-hidden
      className={`absolute inset-0 pointer-events-none ${className}`}
    >
      {dots.map((d, i) => (
        <span
          key={i}
          className="absolute rounded-full ink-splash"
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: d.size,
            height: d.size,
            background: d.color,
            animationDelay: `${d.delay}ms`,
          }}
        />
      ))}
    </div>
  );
}
