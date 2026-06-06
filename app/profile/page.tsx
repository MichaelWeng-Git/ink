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
            tab. Everything lives under /profile/vault. */}
        <OptionTile
          href="/profile/vault"
          hanzi="金"
          label="Vault"
          sub="Coins · Mò Mò outfits."
          tint="apricot"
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
