import { Badge } from "@/components/ui/Badge";
import Leaderboard from "@/components/Leaderboard";

export const metadata = {
  title: "Leaderboard · Ink",
  description: "The best handwriting on Ink.",
};

export default function LeaderboardPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-12 fade-up">
      <Badge variant="secondary" className="mb-4">
        Leaderboard
      </Badge>
      <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-3">
        The cleanest hands.
      </h1>
      <p className="text-muted-foreground leading-relaxed max-w-2xl mb-8">
        Top-scored handwriting from across the site. Tap a card to view full
        size, leave an upvote, or pick the same character to challenge it.
      </p>
      <Leaderboard />
    </div>
  );
}
