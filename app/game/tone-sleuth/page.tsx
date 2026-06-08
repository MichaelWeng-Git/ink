import ToneSleuth from "@/components/ToneSleuth";
import QuitGameButton from "@/components/ui/QuitGameButton";

export const metadata = {
  title: "Tone Sleuth · Ink",
  description: "Find the lying pinyin.",
};

export default function ToneSleuthPage() {
  return (
    <div
      className="mx-auto max-w-2xl px-4 sm:px-6 pb-4 min-h-dvh flex flex-col"
      style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 14px)" }}
    >
      <div className="mt-1 mb-3 flex">
        <QuitGameButton />
      </div>
      <div className="flex-1">
        <ToneSleuth />
      </div>
    </div>
  );
}
