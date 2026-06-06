import Link from "next/link";
import AccountCard from "@/components/AccountCard";
import BackButton from "@/components/ui/BackButton";
import OptionTile from "@/components/ui/OptionTile";
import LensCountTile from "@/components/profile/LensCountTile";

export const metadata = {
  title: "Profile · Ink",
  description: "Your collection — settings and learning history.",
};

/**
 * /profile — stripped to two sections only, per user spec:
 *
 *   • Collection — the things you've earned (Hanzi-dex, medals).
 *   • Settings & History — basics + Lens captures.
 *
 * Cut from the previous layout: Mandarin Power, Mistake Bank banner,
 * "Stats" block, and the long "More" grid of half-baked features.
 * The page now does its job (let me see myself + tune things) without
 * being a kitchen sink.
 */
export default function ProfileHub() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 sm:px-6 pt-10 sm:pt-14 pb-12">
      <div className="mb-4">
        <BackButton fallbackHref="/today" label="Back" variant="pill" />
      </div>
      <header className="mb-6">
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
          Me
        </div>
        <h1 className="text-[40px] sm:text-[48px] font-extrabold tracking-tight leading-[1.05] mb-3">
          Your collection.
        </h1>
      </header>

      <div className="mb-8">
        <AccountCard />
      </div>

      {/* === COLLECTION === */}
      <SectionHeading title="Collection" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        {/* Vault — coin balance + Mò Mò outfit pack. Sits at the top
            of Collection because it's the new earn-and-spend hub. Per
            the IA discipline: ONE new tile, no new section, no new
            tab. Everything lives under /profile/vault.
            Custom coin-pile SVG instead of the "金" hanzi — user:
            "现在为什么外面还是'金'这个字，而不是一个 logo？" */}
        <OptionTile
          href="/profile/vault"
          hanzi="金"
          label="Vault"
          sub="Coins · Mò Mò outfits."
          tint="apricot"
          icon={<CoinIcon />}
        />
        <OptionTile
          href="/profile/words"
          hanzi="字"
          label="Hanzi-dex"
          sub="Every character is a card."
          tint="cinnabar"
        />
        <OptionTile
          href="/profile/medals"
          hanzi="章"
          label="Tier & medals"
          sub="Your battle frame and achievements."
          tint="plum"
        />
      </div>

      {/* === SETTINGS & HISTORY === */}
      <SectionHeading title="Settings & History" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        <OptionTile
          href="/settings"
          hanzi="设"
          label="Settings"
          sub="Display name, theme, reminders."
          tint="sky"
        />
        {/* LensCountTile is a dynamic tile — same shape as OptionTile
            but the `sub` line shows "N words captured" from localStorage. */}
        <LensCountTile />
        <OptionTile
          href="/mistakes"
          hanzi="错"
          label="Mistakes"
          sub="Words you've stumbled on."
          tint="rose"
        />
        <OptionTile
          href="/about"
          hanzi="关"
          label="About Ink"
          sub="The why behind the slow approach."
          tint="jade"
        />
      </div>

      {/* Legal — quiet inline links */}
      <div className="mt-8 pt-6 border-t border-border/60 text-center text-[11px] text-muted-foreground leading-relaxed">
        <Link
          href="/privacy"
          className="hover:text-foreground underline underline-offset-2 font-semibold"
        >
          Privacy
        </Link>
        <span className="mx-2 opacity-60">·</span>
        <Link
          href="/terms"
          className="hover:text-foreground underline underline-offset-2 font-semibold"
        >
          Terms
        </Link>
      </div>
    </div>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-3 px-1">
      {title}
    </div>
  );
}

/**
 * Bespoke coin-pile glyph for the Vault tile — replaces the bare "金"
 * hanzi the user called out. Two stacked coins (back layer + front
 * layer) + a four-point sparkle for that "treasure" feeling. Inherits
 * currentColor so it tints with the apricot-soft chip behind it.
 */
function CoinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={26}
      height={26}
      aria-hidden
      style={{ display: "block" }}
    >
      {/* Back coin — slightly offset down-right so the front coin
          obviously sits on top */}
      <ellipse cx={13} cy={15} rx={6.6} ry={4.2} fill="currentColor" opacity={0.45} />
      {/* Front coin */}
      <ellipse cx={11} cy={11.5} rx={7.2} ry={4.8} fill="currentColor" />
      {/* Coin face — a darker oval inside so the rim reads as a rim */}
      <ellipse cx={11} cy={11.5} rx={5.4} ry={3.2} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.9} />
      {/* ¥ mark — vertical stem + two crossbars */}
      <path
        d="M9 9.5 L 11 11 L 13 9.5 M 8.5 11.5 L 13.5 11.5 M 11 11 L 11 13.5"
        stroke="white"
        strokeWidth={1.1}
        strokeLinecap="round"
        fill="none"
        opacity={0.95}
      />
      {/* Sparkle in the upper right */}
      <path
        d="M19 5 L 19.6 6.6 L 21.2 7.2 L 19.6 7.8 L 19 9.4 L 18.4 7.8 L 16.8 7.2 L 18.4 6.6 z"
        fill="currentColor"
        opacity={0.7}
      />
    </svg>
  );
}
