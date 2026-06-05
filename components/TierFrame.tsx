"use client";

import { type Tier } from "@/lib/tier";

/**
 * Wraps any child (usually an InkBuddy or avatar) in a rank frame.
 * Style scales with tier — higher tiers get more chrome.
 *
 * Brawl-Stars-style: lower = plain ring, higher = double rings + corner
 * notches + animated shimmer at top tier.
 */
export default function TierFrame({
  tier,
  size = 96,
  children,
}: {
  tier: Tier;
  size?: number;
  children: React.ReactNode;
}) {
  const ringWidth = tier.flair === "simple" ? 2 : tier.flair === "double" ? 3 : 3;
  const innerPad = ringWidth + 4;
  const innerSize = size - innerPad * 2;
  const isShimmer = tier.flair === "shimmer";
  const isPatterned = tier.flair === "patterned";
  const isDoubled = tier.flair === "double";
  const isDotted = tier.flair === "dotted";

  return (
    <div
      className="relative inline-grid place-items-center"
      style={{ width: size, height: size }}
    >
      {/* Outer ring — color depends on tier */}
      <div
        className={`absolute inset-0 rounded-full ${
          isShimmer ? "tier-shimmer" : ""
        }`}
        style={{
          background: isShimmer
            ? `conic-gradient(from 0deg, ${tier.color}, ${tier.ring}, ${tier.color}, ${tier.ring}, ${tier.color})`
            : isPatterned
              ? `conic-gradient(${tier.color} 0deg, ${tier.ring} 90deg, ${tier.color} 180deg, ${tier.ring} 270deg, ${tier.color} 360deg)`
              : tier.color,
          padding: ringWidth,
        }}
      >
        {/* Inner surface (creates the ring effect) */}
        <div
          className="w-full h-full rounded-full"
          style={{ background: "var(--surface)" }}
        />
      </div>

      {/* Secondary ring for "double" tier (Ink) */}
      {isDoubled && (
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: ringWidth + 1.5,
            border: `1.5px solid ${tier.ring}`,
            opacity: 0.6,
          }}
        />
      )}

      {/* Corner notches for dotted tiers (Stone / Jade) */}
      {isDotted && (
        <>
          {[0, 90, 180, 270].map((deg) => (
            <span
              key={deg}
              aria-hidden
              className="absolute rounded-full"
              style={{
                width: 6,
                height: 6,
                background: tier.color,
                top: "50%",
                left: "50%",
                transform: `rotate(${deg}deg) translate(${size / 2 - 2}px, 0) rotate(-${deg}deg) translate(-50%, -50%)`,
              }}
            />
          ))}
        </>
      )}

      {/* Tier hanzi badge sitting at the bottom of the ring */}
      <span
        aria-hidden
        className="absolute font-hanzi grid place-items-center rounded-full select-none"
        style={{
          width: Math.max(20, Math.round(size * 0.26)),
          height: Math.max(20, Math.round(size * 0.26)),
          bottom: -2,
          left: "50%",
          transform: "translateX(-50%)",
          background: tier.color,
          color: "white",
          fontSize: Math.max(11, Math.round(size * 0.16)),
          fontWeight: 700,
          boxShadow: "0 2px 6px -2px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.25)",
          lineHeight: 1,
        }}
      >
        {tier.hanzi}
      </span>

      {/* The avatar / buddy in the middle */}
      <div
        className="relative grid place-items-center"
        style={{ width: innerSize, height: innerSize }}
      >
        {children}
      </div>
    </div>
  );
}
