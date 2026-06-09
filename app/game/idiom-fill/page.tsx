import IdiomFill from "@/components/IdiomFill";
import QuitGameButton from "@/components/ui/QuitGameButton";

export const metadata = {
  title: "Idiom Fill · Ink",
  description: "Pick the missing character.",
};

// Mobile header (visible on game pages now) carries safe-area.
export default function IdiomFillPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-3 pb-4 min-h-dvh flex flex-col">
      <div className="mb-3 flex">
        <QuitGameButton />
      </div>
      <div className="flex-1">
        <IdiomFill />
      </div>
    </div>
  );
}
