import ChallengeHero from "@/components/ChallengeHero";
import SeasonMedalCase from "@/components/SeasonMedalCase";
import TodayLeaderboard from "@/components/TodayLeaderboard";
import ChallengeCalendar from "@/components/ChallengeCalendar";
import MedalWall from "@/components/MedalWall";
import WorkShopEntry from "@/components/WorkShopEntry";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Daily Challenge · Ink",
  description:
    "Your medals, your history, and today's leaderboard for the daily challenge.",
};

export default function ChallengePage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10 sm:py-14 fade-up space-y-6">
      <BackButton fallbackHref="/today" label="Back" variant="pill" />
      <ChallengeHero />
      <SeasonMedalCase />
      <WorkShopEntry />
      <TodayLeaderboard />
      <ChallengeCalendar days={30} />
      <MedalWall />
    </div>
  );
}
