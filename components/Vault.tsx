"use client";

import { useEffect, useState } from "react";
import BackButton from "@/components/ui/BackButton";
import { useCoins, spendCoins } from "@/lib/wallet";
import { getFreezeCount, grantFreeze } from "@/lib/streak";
import {
  useInventory,
  addOwned,
  equipOutfit,
} from "@/lib/inventory";
import {
  OUTFITS,
  PACK_PRICE,
  RARITY_COLOR,
  RARITY_LABEL,
  pullOutfit,
  type Outfit,
} from "@/lib/outfits";
import { hapticTap, hapticTriumph, hapticError } from "@/lib/haptic";
import { OutfitGlyph, OutfitLockGlyph } from "@/components/OutfitGlyphs";

/**
 * /profile/vault — the Mò Mò 装扮 vault. Three stacked sections, single
 * page (per the no-IA-bloat rule):
 *
 *   1. Balance hero    — coin count + how to earn more
 *   2. Pack            — open one for PACK_PRICE coins (50)
 *   3. Collection      — owned outfits grid, tap to equip
 *
 * Pulling shows a reveal overlay with the outfit + rarity. New pulls
 * dupe-check against owned; dupes refund 10 coins so the system is
 * never a dead-end.
 */
export default function Vault() {
  const coins = useCoins();
  const inv = useInventory();
  const [pulling, setPulling] = useState(false);
  const [pulled, setPulled] = useState<Outfit | null>(null);
  const [wasDupe, setWasDupe] = useState(false);

  const ownedSet = new Set(inv.owned);

  const openPack = () => {
    if (pulling) return;
    if (coins < PACK_PRICE) {
      hapticError();
      return;
    }
    setPulling(true);
    hapticTap();
    // Spend first; if it fails (shouldn't, we just checked), bail.
    if (!spendCoins(PACK_PRICE)) {
      setPulling(false);
      return;
    }
    // Short delay so the press feels weighted, then reveal.
    window.setTimeout(() => {
      const outfit = pullOutfit();
      const isNew = addOwned(outfit.id);
      if (!isNew) {
        // Dupe — small refund so the pack never feels like a total loss.
        void import("@/lib/wallet").then((m) => m.creditCoins(10));
      }
      setPulled(outfit);
      setWasDupe(!isNew);
      if (outfit.rarity === "legendary") hapticTriumph();
      else hapticTap();
      setPulling(false);
    }, 420);
  };

  const dismissReveal = () => {
    setPulled(null);
    setWasDupe(false);
  };

  return (
    <div className="mx-auto max-w-2xl px-5 sm:px-6 pt-6 pb-12">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-6">
        Vault
      </h1>

      {/* ── Balance hero ────────────────────────────────────────── */}
      <section
        className="rounded-3xl p-5 mb-6 relative overflow-hidden"
        style={{
          background:
            "linear-gradient(180deg, var(--foreground) 0%, #1a1f3a 100%)",
          color: "var(--background)",
          boxShadow:
            "0 12px 28px -10px rgba(13,17,36,0.45), inset 0 1px 0 rgba(255,255,255,0.06)",
        }}
      >
        {/* faint big 金 glyph in the corner */}
        <span
          aria-hidden
          className="absolute font-hanzi select-none pointer-events-none"
          style={{
            fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
            fontSize: 180,
            right: -20,
            top: -34,
            color: "rgba(255,223,128,0.10)",
            lineHeight: 0.85,
          }}
        >
          金
        </span>
        <div className="relative">
          <div
            className="text-[10px] uppercase tracking-[0.42em] font-extrabold mb-1"
            style={{ color: "rgba(245,239,222,0.6)" }}
          >
            Your balance
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className="text-[64px] leading-none font-extrabold tabular-nums"
              style={{ color: "#ffd57a" }}
            >
              {coins}
            </span>
            <span
              className="font-hanzi text-xl"
              style={{ color: "rgba(245,239,222,0.65)", fontWeight: 600 }}
            >
              金
            </span>
          </div>

          <div
            className="mt-4 pt-3 grid grid-cols-3 gap-2"
            style={{ borderTop: "1px dashed rgba(245,239,222,0.18)" }}
          >
            <EarnHint label="Daily" amount="+10" sub="per streak day" />
            <EarnHint label="Game" amount="+3" sub="per play · cap 30/day" />
            <EarnHint label="Boss" amount="+20" sub="per new Rumble clear" />
          </div>
        </div>
      </section>

      {/* ── Pack ────────────────────────────────────────────────── */}
      <section
        className="rounded-3xl p-5 mb-6 relative overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, var(--cinnabar-deep) 0%, var(--cinnabar) 100%)",
          color: "white",
          boxShadow:
            "0 12px 28px -10px rgba(200,54,45,0.4), inset 0 1px 0 rgba(255,255,255,0.18)",
        }}
      >
        <div
          className="text-[10px] uppercase tracking-[0.42em] font-extrabold mb-1"
          style={{ color: "rgba(255,255,255,0.7)" }}
        >
          Mò Mò pack
        </div>
        <div className="font-hanzi text-2xl font-extrabold mb-1">
          默默装扮包
        </div>
        <p className="text-[12px] mb-4" style={{ color: "rgba(255,255,255,0.78)" }}>
          One outfit per pack. Dupes refund 10 金.
        </p>
        <button
          type="button"
          disabled={coins < PACK_PRICE || pulling}
          onClick={openPack}
          className="press inline-flex items-center justify-center h-12 px-6 rounded-full text-sm font-extrabold tracking-tight w-full"
          style={{
            background: coins < PACK_PRICE ? "rgba(255,255,255,0.18)" : "white",
            color: coins < PACK_PRICE ? "rgba(255,255,255,0.5)" : "var(--cinnabar-deep)",
            boxShadow: coins < PACK_PRICE ? "none" : "0 4px 0 rgba(0,0,0,0.25)",
            cursor: coins < PACK_PRICE ? "not-allowed" : "pointer",
          }}
        >
          {pulling
            ? "Opening…"
            : coins < PACK_PRICE
              ? `Need ${PACK_PRICE - coins} more 金`
              : `Open · ${PACK_PRICE} 金`}
        </button>
      </section>

      {/* ── Streak freeze ───────────────────────────────────────── */}
      {/* Duolingo-style insurance — pay 50 金 for a freeze card, auto-
          applied the next time you miss a day. Held in a separate
          store from outfits because they have different mechanics
          (consumed on use vs. permanent). Cap of 3 owned at once. */}
      <StreakFreezeShop />

      {/* ── Collection ──────────────────────────────────────────── */}
      <section>
        <div className="flex items-baseline justify-between mb-3 px-1">
          <div className="text-[11px] uppercase tracking-[0.32em] font-extrabold text-muted-foreground">
            Collection
          </div>
          <div className="text-[11px] font-bold tabular-nums text-muted-foreground">
            {inv.owned.length} / {OUTFITS.length}
          </div>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
          {OUTFITS.map((o) => {
            const owned = ownedSet.has(o.id);
            const equipped = inv.equipped === o.id;
            const rc = RARITY_COLOR[o.rarity];
            return (
              <button
                key={o.id}
                type="button"
                disabled={!owned}
                onClick={() => {
                  hapticTap();
                  equipOutfit(equipped ? null : o.id);
                }}
                className="press rounded-2xl p-3 text-center relative transition-shadow"
                style={{
                  background: owned ? "var(--surface)" : "var(--muted)",
                  border: equipped
                    ? `2px solid ${rc.base}`
                    : "1px solid var(--border)",
                  boxShadow: equipped
                    ? `0 4px 0 ${rc.deep}`
                    : owned
                      ? "0 4px 6px -2px var(--border)"
                      : "none",
                  opacity: owned ? 1 : 0.55,
                  cursor: owned ? "pointer" : "not-allowed",
                  aspectRatio: "1 / 1",
                }}
                aria-label={owned ? (equipped ? `Unequip ${o.name}` : `Equip ${o.name}`) : `Locked: ${o.name}`}
              >
                {/* Bespoke SVG glyph on the outfit's tint — replaces
                    the old iOS emoji per user "那些 icon 不要用 iOS
                    自带的". The colored backing chip lets the white
                    SVG show through; locked tiles use the muted lock
                    glyph on a neutral chip. */}
                <div className="mb-1 flex justify-center" aria-hidden>
                  {owned ? (
                    <span
                      className="grid place-items-center rounded-2xl"
                      style={{
                        width: 52,
                        height: 52,
                        background: o.tint,
                        boxShadow: `0 4px 8px -2px ${rc.deep}`,
                      }}
                    >
                      <OutfitGlyph id={o.id} size={42} />
                    </span>
                  ) : (
                    <span
                      className="grid place-items-center rounded-2xl"
                      style={{
                        width: 52,
                        height: 52,
                        background: "var(--muted)",
                        border: "1px dashed var(--border)",
                      }}
                    >
                      <OutfitLockGlyph size={32} />
                    </span>
                  )}
                </div>
                <div
                  className="text-[10px] font-extrabold tracking-tight truncate"
                  style={{ color: "var(--foreground)" }}
                >
                  {owned ? o.name : "???"}
                </div>
                {equipped && (
                  <span
                    className="absolute top-1 right-1 text-[8px] uppercase tracking-[0.18em] font-extrabold px-1.5 py-0.5 rounded-full"
                    style={{ background: rc.base, color: "white" }}
                  >
                    On
                  </span>
                )}
                {owned && !equipped && (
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
      </section>

      {/* ── Reveal overlay ──────────────────────────────────────── */}
      {pulled && (
        <RevealOverlay
          outfit={pulled}
          isDupe={wasDupe}
          onClose={dismissReveal}
        />
      )}
    </div>
  );
}

function EarnHint({
  label,
  amount,
  sub,
}: {
  label: string;
  amount: string;
  sub: string;
}) {
  return (
    <div>
      <div
        className="text-[10px] uppercase tracking-[0.22em] font-extrabold"
        style={{ color: "rgba(245,239,222,0.55)" }}
      >
        {label}
      </div>
      <div
        className="text-base font-extrabold tabular-nums"
        style={{ color: "#ffd57a" }}
      >
        {amount}
      </div>
      <div
        className="text-[10px] leading-tight"
        style={{ color: "rgba(245,239,222,0.45)" }}
      >
        {sub}
      </div>
    </div>
  );
}

function RevealOverlay({
  outfit,
  isDupe,
  onClose,
}: {
  outfit: Outfit;
  isDupe: boolean;
  onClose: () => void;
}) {
  const rc = RARITY_COLOR[outfit.rarity];
  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center px-5 fade-in"
      style={{
        background: "rgba(15,18,28,0.7)",
        backdropFilter: "blur(8px)",
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pack reveal"
    >
      <div
        className="w-full max-w-sm rounded-3xl p-7 text-center pop relative overflow-hidden"
        style={{
          background:
            "linear-gradient(180deg, var(--surface) 0%, color-mix(in oklab, var(--surface) 88%, var(--background)) 100%)",
          boxShadow: `0 24px 60px -20px ${rc.deep}, 0 8px 16px -8px rgba(0,0,0,0.4)`,
          border: `2px solid ${rc.base}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Big bespoke SVG glyph on the outfit's tint backing — same
            family as the small collection tile, just up-sized for the
            reveal moment. */}
        <div
          className="mx-auto grid place-items-center mb-4"
          style={{
            width: 132,
            height: 132,
            borderRadius: 36,
            background: outfit.tint,
            color: "white",
            boxShadow: `0 12px 22px -8px ${rc.deep}`,
          }}
          aria-hidden
        >
          <OutfitGlyph id={outfit.id} size={104} />
        </div>

        <div
          className="text-[10px] uppercase tracking-[0.42em] font-extrabold mb-1"
          style={{ color: rc.deep }}
        >
          {RARITY_LABEL[outfit.rarity]}
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight mb-2">
          {outfit.name}
        </h2>
        <p className="text-sm text-foreground/75 italic mb-5">
          {outfit.blurb}
        </p>

        {isDupe && (
          <div
            className="rounded-xl px-3 py-2 mb-4 text-[11px] font-bold"
            style={{
              background: "color-mix(in oklab, var(--apricot) 15%, var(--surface))",
              color: "var(--apricot-deep)",
              border: "1px solid var(--apricot)",
            }}
          >
            You already had this — refunded 10 金.
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="press inline-flex items-center justify-center h-11 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{
            background: rc.base,
            boxShadow: `0 5px 0 ${rc.deep}`,
          }}
        >
          Nice ✓
        </button>
      </div>
    </div>
  );
}

// ── Streak Freeze shop ────────────────────────────────────────────

const FREEZE_PRICE = 50;
const FREEZE_MAX = 3;

function StreakFreezeShop() {
  const coins = useCoins();
  const [owned, setOwned] = useState<number>(0);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    setOwned(getFreezeCount());
    const refresh = () => setOwned(getFreezeCount());
    window.addEventListener("ink:streak", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:streak", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const buy = () => {
    if (buying) return;
    if (owned >= FREEZE_MAX) {
      hapticError();
      return;
    }
    if (coins < FREEZE_PRICE) {
      hapticError();
      return;
    }
    setBuying(true);
    if (!spendCoins(FREEZE_PRICE)) {
      hapticError();
      setBuying(false);
      return;
    }
    grantFreeze(1);
    hapticTriumph();
    setOwned(getFreezeCount());
    setTimeout(() => setBuying(false), 300);
  };

  const atMax = owned >= FREEZE_MAX;
  const tooBroke = coins < FREEZE_PRICE;

  return (
    <section className="mb-7">
      <div
        className="rounded-3xl p-5 text-white relative overflow-hidden"
        style={{
          background:
            "radial-gradient(120% 90% at 80% 0%, color-mix(in oklab, #6fb4f0 60%, white) 0%, #4aa3df 55%, #2c7bb4 100%)",
          boxShadow: "0 10px 28px -10px rgba(44, 123, 180, 0.45)",
        }}
      >
        {/* Watermark snowflake */}
        <span
          aria-hidden
          className="absolute pointer-events-none select-none"
          style={{
            fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
            fontSize: 180,
            color: "rgba(255,255,255,0.08)",
            right: "-6%",
            top: "-30%",
            lineHeight: 1,
          }}
        >
          冻
        </span>
        <div className="relative flex items-start gap-4">
          <div
            aria-hidden
            className="grid place-items-center shrink-0 rounded-2xl"
            style={{
              width: 52,
              height: 52,
              background: "rgba(255,255,255,0.18)",
              border: "1.5px solid rgba(255,255,255,0.35)",
              fontSize: 26,
            }}
          >
            ❄
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] uppercase tracking-[0.22em] font-extrabold opacity-80 mb-0.5">
              Streak freeze · 冻结卡
            </div>
            <div className="text-base font-extrabold tracking-tight mb-1">
              Skip a day, keep your streak.
            </div>
            <p className="text-[11px] opacity-75 leading-snug mb-3">
              Auto-applied the next day you miss. Owned: {owned} / {FREEZE_MAX}.
            </p>
            <button
              type="button"
              disabled={buying || atMax || tooBroke}
              onClick={buy}
              className="press inline-flex items-center justify-center h-10 px-5 rounded-full text-[#0d1124] text-sm font-extrabold tracking-tight"
              style={{
                background:
                  atMax || tooBroke ? "rgba(255,255,255,0.22)" : "white",
                color:
                  atMax || tooBroke
                    ? "rgba(255,255,255,0.55)"
                    : "var(--breeze-deep)",
                boxShadow:
                  atMax || tooBroke ? "none" : "0 4px 0 rgba(0,0,0,0.25)",
                cursor: atMax || tooBroke ? "not-allowed" : "pointer",
              }}
            >
              {atMax
                ? "Inventory full"
                : tooBroke
                  ? `Need ${FREEZE_PRICE - coins} more 金`
                  : `Buy · ${FREEZE_PRICE} 金`}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
