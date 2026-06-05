"use client";

import InkBuddy from "@/components/InkBuddy";
import { useMomoPrefs, type MomoPrefs } from "@/lib/momo-store";

/**
 * Customize tab — pick Mò Mò's color and conversational tone.
 *
 * Live preview at the top so the user sees the change instantly. Both
 * settings save to localStorage (`useMomoPrefs`) and the Live tab's
 * mascot + the API's system prompt both react to them.
 *
 * Outfits/装扮 are deliberately deferred — the InkBuddy SVG doesn't yet
 * support overlays. Wiring tone + tint first proves the loop works.
 */

const COLOR_SWATCHES: { name: string; value: string; deep: string }[] = [
  { name: "Honey",    value: "#e89a3c", deep: "#b87422" },
  { name: "Jade",     value: "#1fb37b", deep: "#16855a" },
  { name: "Sky",      value: "#4aa3df", deep: "#2c7bb4" },
  { name: "Plum",     value: "#a96bd8", deep: "#7a45a8" },
  { name: "Rose",     value: "#e87a9b", deep: "#b85075" },
  { name: "Ocean",    value: "#3b8fb6", deep: "#22637f" },
  { name: "Forest",   value: "#5fa86e", deep: "#3d7e4d" },
  { name: "Bronze",   value: "#b58a55", deep: "#7a5a30" },
];

const TONES: { value: MomoPrefs["tone"]; label: string; sub: string }[] = [
  { value: "warm",     label: "Warm",     sub: "Gentle, patient, supportive." },
  { value: "playful",  label: "Playful",  sub: "Jokes around, drops idioms." },
  { value: "strict",   label: "Strict",   sub: "All business, all the time." },
];

export default function MomoCustomize() {
  const { prefs, setPrefs } = useMomoPrefs();

  return (
    <div>
      {/* Live preview */}
      <div
        className="rounded-3xl bg-surface p-6 mb-6 flex items-center gap-5"
        style={{ border: "1px solid var(--border)" }}
      >
        <div className="shrink-0">
          <InkBuddy size={96} mood="happy" tint={prefs.tint} />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-muted-foreground mb-1">
            Preview
          </div>
          <div className="font-extrabold tracking-tight text-lg">
            {COLOR_SWATCHES.find((c) => c.value === prefs.tint)?.name ?? "Custom"} ·{" "}
            {TONES.find((t) => t.value === prefs.tone)?.label}
          </div>
        </div>
      </div>

      {/* Color */}
      <section className="mb-6">
        <div className="text-[10px] uppercase tracking-[0.22em] font-extrabold text-muted-foreground mb-3 px-1">
          Color
        </div>
        {/* outline (NOT boxShadow) for the selected ring — user caught
            it: "颜色点下去后，那个黑框也没有改齐". boxShadow rings
            paint OUTSIDE the element so adjacent tiles overlap them.
            `outline` with negative offset draws INSIDE the tile,
            perfectly aligned to the rounded corner. */}
        <div className="grid grid-cols-4 gap-3">
          {COLOR_SWATCHES.map((c) => {
            const selected = prefs.tint === c.value;
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => setPrefs({ tint: c.value })}
                aria-label={c.name}
                aria-pressed={selected}
                className="press aspect-square rounded-2xl"
                style={{
                  background: c.value,
                  boxShadow: `0 4px 0 ${c.deep}`,
                  outline: selected ? "3px solid var(--foreground)" : "none",
                  outlineOffset: selected ? "-3px" : "0",
                }}
              />
            );
          })}
        </div>
      </section>

      {/* Tone */}
      <section className="mb-6">
        <div className="text-[10px] uppercase tracking-[0.22em] font-extrabold text-muted-foreground mb-3 px-1">
          Tone
        </div>
        <div className="space-y-2">
          {TONES.map((t) => {
            const selected = prefs.tone === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setPrefs({ tone: t.value })}
                aria-pressed={selected}
                className="press w-full text-left rounded-2xl bg-surface p-4"
                style={{
                  border: selected
                    ? "2px solid var(--foreground)"
                    : "2px solid var(--border)",
                }}
              >
                <div className="text-base font-extrabold tracking-tight mb-0.5">
                  {t.label}
                </div>
                <div className="text-xs text-muted-foreground">{t.sub}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Outfits — placeholder for the future */}
      <section>
        <div className="text-[10px] uppercase tracking-[0.22em] font-extrabold text-muted-foreground mb-3 px-1">
          Outfits
        </div>
        <div
          className="rounded-2xl bg-surface p-5 text-center text-sm text-muted-foreground"
          style={{ border: "1px dashed var(--border)" }}
        >
          Coming soon — hats, scarves, brush poses.
        </div>
      </section>
    </div>
  );
}
