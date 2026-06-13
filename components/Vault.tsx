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
  PACKS,
  RARITY_COLOR,
  RARITY_LABEL,
  pullOutfit,
  type Outfit,
  type Pack,
} from "@/lib/outfits";
import { hapticTap, hapticTriumph, hapticError } from "@/lib/haptic";
import { OutfitGlyph, OutfitLockGlyph } from "@/components/OutfitGlyphs";
import InkBuddy from "@/components/InkBuddy";
import { outfitById } from "@/lib/outfits";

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

  const openPack = (packId?: string) => {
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
      const outfit = pullOutfit(packId);
      // Insurance against future pack-data drift: if a pack's
      // outfitIds ever reference ids missing from OUTFITS, pullOutfit
      // could come back empty. Refund the spend and bail rather than
      // crashing on outfit.id (white screen).
      if (!outfit) {
        void import("@/lib/wallet").then((m) => m.creditCoins(PACK_PRICE));
        setPulling(false);
        return;
      }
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

      {/* ─── Apple Game Center-style header card ────────────────────
          User: "你可以把它做成跟 GameKit 一模一样，布局什么都和它做
          的差不多". Game Center's top of screen is a single hero card
          with the player's avatar + name on a tinted background, then
          stats inline. Here:
            - Mò Mò avatar (with equipped charm overlay) = identity
            - Wallet count = primary stat
            - Daily / Game / Boss earn rates = secondary
          This replaces the old "Vault" h1 + separate balance card —
          everything that's about WHO YOU ARE lives in one frame, like
          Game Center. */}
      <ProfileHero coins={coins} equippedId={inv.equipped} />

      {/* ─── Streak freeze — directly under the balance hero so the
            user sees their "save my streak" insurance the moment they
            land in the Vault, instead of buried at the bottom. User:
            "can you add the freezing thing just be below the balance
            box". */}
      <StreakFreezeShop />

      {/* ─── Packs carousel — themed, horizontal scroll ─────────────
          Apple Game Center renders "Recent Games" / "Friends Playing"
          as a horizontal-snap carousel with cover art tiles. Mirror
          that for Packs: each pack is its own coverable tile in a
          row that scrolls sideways. User wants different THEMES
          (Garden, Festival, Scholar, Mythic), not different rarities. */}
      <SectionHeader title="Packs" sub={`Tap a pack · ${PACK_PRICE} 金 each`} />
      <div
        className="-mx-5 sm:-mx-6 px-5 sm:px-6 mb-7 flex gap-3 overflow-x-auto"
        style={{
          scrollSnapType: "x mandatory",
          scrollPaddingLeft: 20,
          scrollbarWidth: "none",
        }}
      >
        {PACKS.map((p) => (
          <PackCoverTile
            key={p.id}
            pack={p}
            coins={coins}
            pulling={pulling}
            onOpen={() => openPack(p.id)}
          />
        ))}
      </div>

      {/* ─── Charms achievement grid ──────────────────────────────
          Game Center's "Achievements" is a grid of locked + unlocked
          icons with a progress label. Same shape here. */}
      <SectionHeader
        title="Charms"
        sub={`${inv.owned.length} of ${OUTFITS.length} unlocked`}
      />
      <section className="mb-6">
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

/* ─── Profile hero — Game Center "player card" ─────────────────────
 *
 * Apple Game Center's screen opens with a single hero card: avatar,
 * name, score chip. Mirror that here. Mò Mò is the avatar, the
 * wallet balance is the score, and the equipped charm shows as a
 * small badge on the buddy so the player feels their loadout. */
function ProfileHero({
  coins,
  equippedId,
}: {
  coins: number;
  equippedId: string | null;
}) {
  const equipped = equippedId ? outfitById(equippedId) : undefined;
  return (
    <section
      className="relative rounded-3xl mb-7 overflow-hidden"
      style={{
        background:
          "linear-gradient(160deg, var(--foreground) 0%, #1a1f3a 60%, #2a2755 100%)",
        color: "var(--background)",
        boxShadow:
          "0 18px 36px -16px rgba(13,17,36,0.45), inset 0 1px 0 rgba(255,255,255,0.06)",
      }}
    >
      <span
        aria-hidden
        className="absolute font-hanzi select-none pointer-events-none"
        style={{
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontSize: 220,
          right: -28,
          top: -52,
          color: "rgba(255,223,128,0.08)",
          lineHeight: 0.85,
        }}
      >
        墨
      </span>
      <div className="relative p-5 sm:p-6 flex items-center gap-5">
        <div className="shrink-0 relative">
          <span
            className="grid place-items-center rounded-full"
            style={{
              width: 84,
              height: 84,
              background: "rgba(255,255,255,0.08)",
              border: "1.5px solid rgba(255,255,255,0.22)",
            }}
          >
            <InkBuddy
              size={72}
              mood="happy"
              tint={equipped?.tint ?? "var(--cinnabar)"}
            />
          </span>
          {equipped && (
            <span
              aria-hidden
              className="absolute"
              style={{
                bottom: -2,
                right: -4,
                width: 32,
                height: 32,
                borderRadius: 12,
                background: equipped.tint,
                display: "grid",
                placeItems: "center",
                boxShadow:
                  "0 4px 10px -2px rgba(0,0,0,0.35), 0 0 0 3px #1a1f3a",
              }}
            >
              <OutfitGlyph id={equipped.id} size={22} />
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div
            className="text-[10px] uppercase tracking-[0.42em] font-extrabold mb-1"
            style={{ color: "rgba(245,239,222,0.55)" }}
          >
            Wallet
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span
              className="text-[44px] sm:text-[52px] leading-none font-extrabold tabular-nums"
              style={{ color: "#ffd57a" }}
            >
              {coins}
            </span>
            <span
              className="font-hanzi text-lg"
              style={{ color: "rgba(245,239,222,0.65)", fontWeight: 600 }}
            >
              金
            </span>
          </div>
          {equipped && (
            <div
              className="text-[11px] font-bold"
              style={{ color: "rgba(245,239,222,0.7)" }}
            >
              ✦ Wearing <span style={{ color: "#fff" }}>{equipped.name}</span>
            </div>
          )}
        </div>
      </div>
      <div
        className="grid grid-cols-3 gap-0 px-5 pb-4 pt-1"
        style={{ borderTop: "1px dashed rgba(245,239,222,0.18)" }}
      >
        <EarnHint label="Daily" amount="+10" sub="streak day" />
        <EarnHint label="Game" amount="+3" sub="per play" />
        <EarnHint label="Boss" amount="+20" sub="Rumble win" />
      </div>
    </section>
  );
}

/* Game Center-style section header. Bold title left, faint sub right.
 * Used for "Packs" and "Charms" rows. */
function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex items-baseline justify-between mb-3 px-1">
      <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
        {title}
      </h2>
      {sub && (
        <div className="text-[11px] font-bold text-muted-foreground tabular-nums">
          {sub}
        </div>
      )}
    </div>
  );
}

/* ─── Pack cover tile (themed) ──────────────────────────────────────
 *
 * One pack = one tile. Each themed pack defines its own gradient
 * cover + watermark hanzi (e.g. 园 / 节 / 文 / 神). Tile is the
 * size of a Game Center game-card tile — vertical aspect, 160px
 * wide, scroll-snaps in a horizontal carousel.
 *
 * Cover art: currently the visual identity is CSS gradient + giant
 * hanzi watermark + cinnabar ribbon. User asked for AI-generated
 * cover photos in a future pass — when they exist, swap the CSS
 * face for an <img> filling the top 60% of the tile and the rest
 * (title, price, button) stays the same. */
function PackCoverTile({
  pack,
  coins,
  pulling,
  onOpen,
}: {
  pack: Pack;
  coins: number;
  pulling: boolean;
  onOpen: () => void;
}) {
  const broke = coins < PACK_PRICE;
  // Real booster-pack tile — vertical, sandwich layout: top banner
  // (pack name) + cover art middle + bottom banner (price + Open),
  // plus vertical glossy plastic-wrap stripes overlaid so it reads
  // as a SEALED pack you'd buy in a shop, not a flat card.
  // User: "it doesn't look like a pack".
  return (
    <button
      type="button"
      disabled={broke || pulling}
      onClick={onOpen}
      className="press relative text-left shrink-0 rounded-2xl"
      style={{
        width: 168,
        height: 270,
        background: pack.accent,
        border: "2.5px solid var(--foreground)",
        cursor: broke ? "not-allowed" : "pointer",
        scrollSnapAlign: "start",
        opacity: broke ? 0.65 : 1,
        boxShadow:
          "0 5px 0 var(--foreground), 0 16px 30px -12px rgba(13,17,36,0.35)",
        padding: 0,
        overflow: "hidden",
      }}
      aria-label={
        broke
          ? `${pack.name} pack — need ${PACK_PRICE - coins} more coins`
          : `Open ${pack.name} pack for ${PACK_PRICE} coins`
      }
    >
      {/* TOP BANNER — pack name on accent color, like the foil top
          of a TCG booster ("MÒ MÒ PACK · GARDEN") */}
      <div
        className="relative flex items-center justify-center"
        style={{
          height: 32,
          background: pack.accent,
          borderBottom: "1.5px solid rgba(0,0,0,0.18)",
        }}
      >
        <span
          className="text-[10px] uppercase tracking-[0.32em] font-extrabold"
          style={{ color: "rgba(255,255,255,0.95)" }}
        >
          {pack.name}
        </span>
      </div>

      {/* COVER ART MIDDLE — the BIG image panel. Sits between the two
          banners so it reads as the front of a sealed pack. */}
      <div
        className="relative w-full overflow-hidden"
        style={{
          height: 168,
          background: `linear-gradient(140deg, ${pack.cover.from} 0%, ${pack.cover.to} 100%)`,
          borderBottom: "1.5px solid rgba(0,0,0,0.18)",
        }}
      >
        {pack.coverImage && (
          <img
            src={pack.coverImage}
            alt=""
            draggable={false}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center",
              userSelect: "none",
              pointerEvents: "none",
            }}
          />
        )}
        {!pack.coverImage && (
          <span
            className="absolute font-hanzi select-none pointer-events-none"
            style={{
              fontFamily:
                "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
              fontSize: 160,
              top: "4%",
              left: "-6%",
              color: "rgba(255,255,255,0.25)",
              lineHeight: 0.85,
              letterSpacing: "-0.06em",
              fontWeight: 700,
            }}
            aria-hidden
          >
            {pack.hanzi}
          </span>
        )}
        {/* GLOSSY PLASTIC-WRAP STRIPES — two thin vertical white
            highlights overlay the cover, simulating light bouncing
            off shrink-wrap. This is the trick that screams "sealed
            pack" instead of "flat card". */}
        <span
          aria-hidden
          className="absolute top-0 bottom-0 pointer-events-none"
          style={{
            left: "18%",
            width: 8,
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.0) 0%, rgba(255,255,255,0.45) 30%, rgba(255,255,255,0.0) 100%)",
            filter: "blur(2px)",
            mixBlendMode: "screen",
          }}
        />
        <span
          aria-hidden
          className="absolute top-0 bottom-0 pointer-events-none"
          style={{
            left: "70%",
            width: 4,
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.0) 0%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0.0) 100%)",
            filter: "blur(2px)",
            mixBlendMode: "screen",
          }}
        />
      </div>

      {/* BOTTOM BANNER — hanzi name + Open + price chip */}
      <div
        className="relative px-2.5 flex items-center justify-between gap-1"
        style={{
          background: pack.accent,
          color: "white",
          height: 60,
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="font-hanzi text-[13px] font-extrabold leading-tight truncate">
            {pack.nameZh}
          </div>
          <div
            className="text-[10px] font-bold tabular-nums mt-0.5"
            style={{ color: "#ffd57a" }}
          >
            {PACK_PRICE} 金
          </div>
        </div>
        <span
          className="shrink-0 inline-flex items-center justify-center h-8 px-3 rounded-full text-[11px] font-extrabold tracking-tight"
          style={{
            background: broke ? "rgba(255,255,255,0.18)" : "white",
            color: broke ? "rgba(255,255,255,0.6)" : pack.accent,
            boxShadow: broke ? "none" : "0 2px 0 rgba(0,0,0,0.22)",
          }}
        >
          {pulling ? "…" : broke ? "Locked" : "Open"}
        </span>
      </div>
    </button>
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
