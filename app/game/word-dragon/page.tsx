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
// Global mobile header is back on game pages (AppShell stopped
// flagging them fullscreen) and carries its own safe-area inset.
// Adding another max(env, …) here was stacking two insets and
// leaving a huge empty band under the header. Plain `pt-3` is
// all the breathing room the Quit chip needs. User: "你那个
// background 上面明明有那么大空间，你就不能把那个移上去吗？".
export default function WordDragonPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-3 pb-4 min-h-dvh flex flex-col">
      <div className="mb-3 flex">
        <QuitGameButton />
      </div>
      <div className="flex-1 flex flex-col">
        <WordDragon />
      </div>
    </div>
  );
}
