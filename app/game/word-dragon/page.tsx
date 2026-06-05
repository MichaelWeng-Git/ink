import WordDragon from "@/components/WordDragon";
import QuitGameButton from "@/components/ui/QuitGameButton";

export const metadata = {
  title: "Word Dragon · Ink",
  description: "Chain Chinese words. One miss ends the dragon.",
};

// Stripped per user "进到每个游戏里面时，那个很长的简介要去掉":
//   - "Word Dragon" eyebrow
//   - "Chain them together." headline
//   - explanatory paragraph
// Game itself communicates rules. Back button replaced with QuitGameButton
// which prompts double-confirm before exiting.
export default function WordDragonPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-3 pb-4 min-h-dvh flex flex-col">
      <div className="mb-3 flex">
        <QuitGameButton />
      </div>
      <div className="flex-1">
        <WordDragon />
      </div>
    </div>
  );
}
