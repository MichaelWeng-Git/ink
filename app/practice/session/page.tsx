import DailySession from "@/components/DailySession";
import { Badge } from "@/components/ui/Badge";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Practice · Ink",
  description: "Today's five-minute session.",
};

export default function PracticePage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 fade-up">
      <div className="mb-6">
        <BackButton fallbackHref="/practice" label="Back" variant="pill" />
      </div>

      <div className="flex items-center justify-between mb-6">
        <Badge variant="cinnabar">Today&apos;s session</Badge>
        <span className="text-xs text-muted-foreground tabular-nums">
          ~5 min
        </span>
      </div>

      <DailySession />
    </div>
  );
}
