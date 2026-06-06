import DuelMedals from "@/components/DuelMedals";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Medals · Ink",
  description: "Monthly Duel seasons + Apple-Watch-style badges.",
};

/**
 * /profile/medals — redesigned per user spec: monthly Duel seasons
 * with a participation badge for everyone who plays + gold/silver/
 * bronze at month-end for the top 3. Apple-Watch-style circular
 * medals across the grid below the current-season hero.
 *
 * The previous TierCard + AchievementStrip combo (per-challenge
 * vocab/reading/writing medals) is gone — those overlap visually
 * with Hanzi-dex and don't fit the "month-by-month battle record"
 * vibe the user asked for.
 */
export default function MedalsPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 sm:px-6 pt-10 sm:pt-14 pb-12">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Medals
        </h1>
      </header>
      <DuelMedals />
    </div>
  );
}
