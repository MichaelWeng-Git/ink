import AchievementStrip from "@/components/AchievementStrip";
import TierCard from "@/components/TierCard";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Medals · Ink",
  description: "Your tier and the achievements.",
};

// Back was a hardcoded grey "← Profile" link that ALWAYS routed to
// /profile — even when the user landed here from /game's rank strip.
// User reported the resulting loop: /game → /profile/medals → "Back"
// → /profile → browser-back → /profile/medals → stuck. Real BackButton
// honors actual history (router.back()) and only falls back to /game
// when there isn't any.
export default function MedalsPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 sm:px-6 pt-10 sm:pt-14 pb-12">
      <div className="mb-4">
        <BackButton fallbackHref="/game" label="Back" variant="pill" />
      </div>
      <header className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Medals
        </h1>
      </header>
      <div className="space-y-4">
        <TierCard />
        <AchievementStrip />
      </div>
    </div>
  );
}
