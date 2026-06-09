import ToneSleuth from "@/components/ToneSleuth";
import QuitGameButton from "@/components/ui/QuitGameButton";

export const metadata = {
  title: "Tone Sleuth · Ink",
  description: "Find the lying pinyin.",
};

// Mobile header (visible on game pages now) carries safe-area.
export default function ToneSleuthPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 pt-3 pb-4 min-h-dvh flex flex-col">
      <div className="mb-3 flex">
        <QuitGameButton />
      </div>
      <div className="flex-1">
        <ToneSleuth />
      </div>
    </div>
  );
}
