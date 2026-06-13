import GameList from "@/components/GameList";

export const metadata = {
  title: "Game · Ink",
  description: "Four hand-picked games to sharpen your Chinese.",
};

/**
 * /game — Strategy 1 "cut 50%, polish 50%" pass.
 *
 * Hidden: PlayHero (multiplayer rooms aren't reliably joining),
 * RankProgressStrip (depends on Ranked Duel which is hidden). Both
 * imports/components left in the codebase for revival when Play
 * rooms are end-to-end working.
 *
 * What ships: a clean 2×2 grid of the four working games (Ink Rumble,
 * Word Dragon, Tone Sleuth, Idiom Fill).
 */
export default function GameHub() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 sm:px-6 pt-3 pb-24 md:pb-12">
      <GameList />
    </div>
  );
}
