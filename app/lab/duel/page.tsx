import DuelRoot from "@/components/DuelRoot";

export const metadata = {
  title: "Duel · Ink lab",
  description:
    "Experimental: ranked idiom duel against bot opponents skinned as players.",
};

export default function DuelLabPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 sm:py-14 fade-up">
      <div className="mb-6 rounded-2xl border border-dashed border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <span className="font-bold text-foreground mr-2">Lab · 实验</span>
        Hidden preview. Bot opponents only — not wired into the main nav yet.
      </div>
      <DuelRoot />
    </div>
  );
}
