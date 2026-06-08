import IdiomFill from "@/components/IdiomFill";
import QuitGameButton from "@/components/ui/QuitGameButton";

export const metadata = {
  title: "Idiom Fill · Ink",
  description: "Pick the missing character.",
};

export default function IdiomFillPage() {
  return (
    <div
      className="mx-auto max-w-2xl px-4 sm:px-6 pb-4 min-h-dvh flex flex-col"
      // Safe-area top so the Quit button stays clear of the iOS
      // Dynamic Island / notch. Was `pt-3` (fixed 12px), Back lived
      // UNDER the island on 14 Pro+.
      style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 14px)" }}
    >
      <div className="mt-1 mb-3 flex">
        <QuitGameButton />
      </div>
      <div className="flex-1">
        <IdiomFill />
      </div>
    </div>
  );
}
