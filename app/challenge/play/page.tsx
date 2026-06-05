import DailyChallengeGame from "@/components/DailyChallengeGame";

export const metadata = {
  title: "Daily Challenge · Ink",
  description: "60-second speed round. Bronze, silver, gold.",
};

export default function ChallengePlayPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:py-14 fade-up">
      <DailyChallengeGame />
    </div>
  );
}
