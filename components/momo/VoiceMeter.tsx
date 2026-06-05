"use client";

/**
 * VoiceMeter — pure presentational. Takes `level` (array of 5
 * numbers, 0..1) from the parent's voice-capture hook. No mic
 * access here — that was causing double permission prompts and
 * conflicts. The capture hook (lib/voice-capture.ts) owns the
 * single AnalyserNode.
 *
 * 5 vertical bars that grow with the live mic amplitude.
 */
export default function VoiceMeter({
  level,
  tint = "var(--cinnabar)",
}: {
  level: number[];
  tint?: string;
}) {
  const safe = (level.length === 5 ? level : [0.1, 0.1, 0.1, 0.1, 0.1]).map(
    (v) => Math.max(0, Math.min(1, v)),
  );
  return (
    <div
      className="flex items-end justify-center gap-1.5 h-10"
      role="presentation"
      aria-label="Voice level"
    >
      {safe.map((v, i) => (
        <span
          key={i}
          aria-hidden
          style={{
            display: "inline-block",
            width: 6,
            height: `${Math.max(10, v * 100)}%`,
            background: tint,
            borderRadius: 999,
            transition: "height 50ms cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        />
      ))}
    </div>
  );
}
