import PlayHero from "@/components/PlayHero";
import GameList from "@/components/GameList";
import RankProgressStrip from "@/components/game/RankProgressStrip";

export const metadata = {
  title: "Game · Ink",
  description:
    "Card duels, daily challenges, and rooms with friends. Climb 段位.",
};

/**
 * /game — rebuilt to the user's sketch: the dark "Play" hero (Create /
 * Join), a "Search games" bar, then wide game cards that each show an
 * illustration, title, description and your play stat. Single column,
 * fills the width, scrolls smoothly. Rank moved to the top-bar chip.
 */
export default function GameHub() {
  // Tight padding + small gap so PlayHero + 2×2 grid fit one phone
  // screen without scrolling. User spec: "game page need to be one
  // page so no scrolling down and make a confirm button when starting
  // a game". Confirmation lives inside GameList's tap → modal flow.
  return (
    <div className="mx-auto w-full max-w-xl px-4 sm:px-6 pt-3 pb-24 md:pb-12">
      <PlayHero className="mb-3" />
      <RankProgressStrip />
      <GameList />
    </div>
  );
}
