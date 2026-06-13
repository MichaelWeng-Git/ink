"use client";

import { useState } from "react";
import Link from "next/link";
import InkBuddy from "@/components/InkBuddy";
import { useMomoPrefs, type MomoPrefs } from "@/lib/momo-store";
import { useInventory, equipOutfit } from "@/lib/inventory";
import { OUTFITS, RARITY_COLOR, RARITY_LABEL, outfitById } from "@/lib/outfits";
import { OutfitGlyph } from "@/components/OutfitGlyphs";
import { hapticTap, hapticSuccess } from "@/lib/haptic";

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
  // Read the equipped outfit so the preview ACTUALLY shows the
  // selected charm — the old preview only rendered tint, so
  // equipping a Coin Charm did nothing visible. User: "我给陌陌
  // 那边点了 Outfit，点了这个 Coin Charm，它也没装扮上去啊".
  const inv = useInventory();
  const equippedOutfit = inv.equipped ? outfitById(inv.equipped) : null;

  return (
    <div>
      {/* Live preview */}
      <div
        className="rounded-3xl bg-surface p-6 mb-6 flex items-center gap-5"
        style={{ border: "1px solid var(--border)" }}
      >
        <div className="shrink-0 relative">
          <InkBuddy size={96} mood="happy" tint={prefs.tint} />
          {/* Equipped charm — outside the silhouette, lower-right,
              so it doesn't cover Mò Mò's face. */}
          {equippedOutfit && (
            <span
              aria-hidden
              className="absolute pop"
              style={{
                bottom: "8%",
                right: "0%",
                width: 26,
                height: 26,
                borderRadius: "50%",
                background: equippedOutfit.tint,
                display: "grid",
                placeItems: "center",
                boxShadow:
                  "inset 0 -2px 3px rgba(0,0,0,0.18), 0 3px 6px -2px rgba(0,0,0,0.25), 0 0 0 2px rgba(255,255,255,0.92)",
              }}
            >
              <OutfitGlyph id={equippedOutfit.id} size={16} />
            </span>
          )}
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-muted-foreground mb-1">
            Preview
          </div>
          <div className="font-extrabold tracking-tight text-lg">
            {COLOR_SWATCHES.find((c) => c.value === prefs.tint)?.name ?? "Custom"} ·{" "}
            {TONES.find((t) => t.value === prefs.tone)?.label}
          </div>
          {equippedOutfit && (
            <div
              className="text-[11px] font-bold mt-1"
              style={{ color: RARITY_COLOR[equippedOutfit.rarity].deep }}
            >
              ✦ {equippedOutfit.name}
            </div>
          )}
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

      {/* Outfits — real inventory now. Pulled from the Vault pack
          system. User: "卡包里抽中的装扮，那个 outfit 就放在陌陌那
          一页的最下面". Tap an owned outfit to equip; tap again to
          unequip. Empty state nudges toward /profile/vault. */}
      <OutfitsSection />

      {/* Save button — user explicitly asked for one ("add the save
          button for the cutimze page for momo"). Prefs already write
          to localStorage on every setPrefs call (live save), so this
          button's job is reassurance: show "Saved ✓" for 1.4s so the
          user has confidence the choices stuck. */}
      <CustomizeSaveButton />
    </div>
  );
}

function CustomizeSaveButton() {
  const [saved, setSaved] = useState(false);
  const onSave = () => {
    hapticSuccess();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1400);
  };
  return (
    <div className="mt-7">
      <button
        type="button"
        onClick={onSave}
        disabled={saved}
        className="press w-full h-12 rounded-full text-white text-sm font-extrabold tracking-tight transition-colors"
        style={{
          background: saved ? "var(--jade)" : "var(--foreground)",
          boxShadow: saved
            ? "0 5px 0 var(--jade-deep)"
            : "0 5px 0 color-mix(in oklab, black 25%, var(--foreground))",
          cursor: saved ? "default" : "pointer",
        }}
      >
        {saved ? "Saved ✓" : "Save"}
      </button>
    </div>
  );
}

/**
 * Owned outfits grid + equip control. Lives at the bottom of the
 * Mò Mò Customize tab — same spot the user wears the gear they
 * pulled from the Vault pack.
 */
function OutfitsSection() {
  const inv = useInventory();
  const owned = inv.owned
    .map((id) => outfitById(id))
    .filter((o): o is NonNullable<ReturnType<typeof outfitById>> => !!o);
  const equippedOutfit = inv.equipped ? outfitById(inv.equipped) : null;

  return (
    <section>
      <div className="flex items-baseline justify-between mb-3 px-1">
        <div className="text-[10px] uppercase tracking-[0.22em] font-extrabold text-muted-foreground">
          Outfits
        </div>
        <div className="text-[10px] font-bold tabular-nums text-muted-foreground">
          {owned.length} / {OUTFITS.length}
        </div>
      </div>

      {owned.length === 0 ? (
        <div
          className="rounded-2xl bg-surface p-5 text-center"
          style={{ border: "1px dashed var(--border)" }}
        >
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">
            No outfits yet. Open a pack in the Vault to start your closet.
          </p>
          <Link
            href="/profile/vault"
            className="press inline-flex items-center justify-center h-10 px-5 rounded-full text-white text-sm font-extrabold tracking-tight"
            style={{
              background: "var(--cinnabar)",
              boxShadow: "0 4px 0 var(--cinnabar-deep)",
            }}
          >
            Open Vault →
          </Link>
        </div>
      ) : (
        <>
          {equippedOutfit && (
            <div
              className="rounded-2xl p-3 mb-3 flex items-center gap-3"
              style={{
                background:
                  "color-mix(in oklab, " +
                  equippedOutfit.tint +
                  " 8%, var(--surface))",
                border: `1px solid ${equippedOutfit.tint}`,
              }}
            >
              <span
                className="grid place-items-center rounded-xl shrink-0"
                style={{
                  width: 44,
                  height: 44,
                  background: equippedOutfit.tint,
                  color: "white",
                }}
                aria-hidden
              >
                <OutfitGlyph id={equippedOutfit.id} size={34} />
              </span>
              <div className="min-w-0 flex-1">
                <div
                  className="text-[10px] uppercase tracking-[0.32em] font-extrabold"
                  style={{
                    color: RARITY_COLOR[equippedOutfit.rarity].deep,
                  }}
                >
                  Wearing
                </div>
                <div className="text-sm font-extrabold tracking-tight truncate">
                  {equippedOutfit.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  equipOutfit(null);
                }}
                className="press shrink-0 h-8 px-3 rounded-full text-[11px] font-extrabold tracking-tight"
                style={{
                  background: "var(--background)",
                  border: "1.5px solid var(--border)",
                  color: "var(--foreground)",
                }}
              >
                Take off
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {owned.map((o) => {
              const isEquipped = inv.equipped === o.id;
              const rc = RARITY_COLOR[o.rarity];
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    hapticTap();
                    equipOutfit(isEquipped ? null : o.id);
                  }}
                  className="press rounded-2xl p-2.5 text-center relative transition-shadow"
                  style={{
                    background: "var(--surface)",
                    border: isEquipped
                      ? `2px solid ${rc.base}`
                      : "1px solid var(--border)",
                    boxShadow: isEquipped
                      ? `0 4px 0 ${rc.deep}`
                      : "0 2px 4px -2px var(--border)",
                    aspectRatio: "1 / 1",
                  }}
                  aria-label={
                    isEquipped ? `Unequip ${o.name}` : `Equip ${o.name}`
                  }
                >
                  <div
                    className="mx-auto grid place-items-center rounded-xl mb-1"
                    style={{
                      width: 42,
                      height: 42,
                      background: o.tint,
                      color: "white",
                    }}
                  >
                    <OutfitGlyph id={o.id} size={32} />
                  </div>
                  <div
                    className="text-[10px] font-extrabold tracking-tight truncate"
                    style={{ color: "var(--foreground)" }}
                  >
                    {o.name}
                  </div>
                  {isEquipped && (
                    <span
                      className="absolute top-1 right-1 text-[8px] uppercase tracking-[0.18em] font-extrabold px-1.5 py-0.5 rounded-full"
                      style={{ background: rc.base, color: "white" }}
                    >
                      On
                    </span>
                  )}
                  {!isEquipped && (
                    <span
                      className="absolute top-1 right-1 text-[8px] uppercase tracking-[0.18em] font-extrabold"
                      style={{ color: rc.deep }}
                    >
                      {RARITY_LABEL[o.rarity].charAt(0)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 text-center">
            <Link
              href="/profile/vault"
              className="text-[11px] font-bold underline underline-offset-4 text-muted-foreground hover:text-foreground"
            >
              Get more outfits in the Vault →
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
