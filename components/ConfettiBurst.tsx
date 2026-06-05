"use client";

import { useEffect, useState } from "react";

/**
 * Decorative confetti — 36 tiny colored ink-blob particles that fly out
 * from the center of the screen and fade. Pure CSS animations, no canvas.
 *
 * Mount inside a celebration view; it plays for ~1.6s and then sits idle
 * (DOM is cheap to leave). Each particle gets a random angle, distance,
 * rotation, hue from the brand palette.
 */
const CONFETTI_HANZI = ["好", "妙", "绝", "棒", "赞", "强", "通", "成"];
const PALETTE = [
  "var(--cinnabar)",
  "var(--jade)",
  "var(--sky)",
  "var(--plum)",
  "var(--apricot)",
  "var(--breeze)",
  "var(--rose)",
  "#FFE066",
];

type Particle = {
  angle: number;
  distance: number;
  rotate: number;
  delay: number;
  color: string;
  ch: string;
  scale: number;
};

function makeParticles(n = 36): Particle[] {
  const out: Particle[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      angle: Math.random() * 360,
      distance: 100 + Math.random() * 220,
      rotate: -180 + Math.random() * 360,
      delay: Math.random() * 120,
      color: PALETTE[i % PALETTE.length],
      // Mostly dots, some hanzi for character
      ch: i % 4 === 0 ? CONFETTI_HANZI[i % CONFETTI_HANZI.length] : "",
      scale: 0.7 + Math.random() * 0.8,
    });
  }
  return out;
}

export default function ConfettiBurst() {
  // Generate particles client-side only (avoids SSR/CSR random mismatch)
  const [particles, setParticles] = useState<Particle[]>([]);
  useEffect(() => {
    setParticles(makeParticles());
  }, []);

  if (particles.length === 0) return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-[55] pointer-events-none overflow-hidden"
    >
      <style>{`
        @keyframes ink-burst {
          0%   { transform: translate(-50%, -50%) rotate(0deg) scale(0.3); opacity: 0; }
          15%  { opacity: 1; }
          100% {
            transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) rotate(var(--rot)) scale(var(--scl));
            opacity: 0;
          }
        }
        .ink-burst-particle {
          position: absolute;
          left: 50%;
          top: 38%;
          transform: translate(-50%, -50%);
          animation: ink-burst 1600ms cubic-bezier(0.15, 0.5, 0.25, 1) forwards;
          will-change: transform, opacity;
        }
      `}</style>
      {particles.map((p, i) => {
        const rad = (p.angle * Math.PI) / 180;
        const dx = Math.cos(rad) * p.distance;
        const dy = Math.sin(rad) * p.distance;
        return (
          <span
            key={i}
            className="ink-burst-particle font-hanzi"
            style={{
              ["--dx" as string]: `${dx}px`,
              ["--dy" as string]: `${dy}px`,
              ["--rot" as string]: `${p.rotate}deg`,
              ["--scl" as string]: `${p.scale}`,
              animationDelay: `${p.delay}ms`,
              color: p.color,
              fontSize: p.ch ? 20 : 10,
              fontWeight: 700,
              lineHeight: 1,
              // Tiny dot when no hanzi
              width: p.ch ? undefined : 10,
              height: p.ch ? undefined : 10,
              borderRadius: p.ch ? undefined : 999,
              background: p.ch ? undefined : p.color,
            }}
          >
            {p.ch}
          </span>
        );
      })}
    </div>
  );
}
