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
    <div
      className="mx-auto max-w-2xl px-4 sm:px-6 pb-4 min-h-dvh flex flex-col"
      // Safe-area top — was `pt-3` (12px), Back button landed UNDER the
      // Dynamic Island. User: "为什么我的返回键还是在灵动岛的上面？".
      // `max()` keeps phones without an inset (older iPhone, Android,
      // desktop) at a comfortable 14px floor.
      style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 14px)" }}
    >
      <div className="mt-1 mb-3 flex">
        <QuitGameButton />
      </div>
      <div className="flex-1 flex flex-col">
        <WordDragon />
      </div>
    </div>
  );
}
