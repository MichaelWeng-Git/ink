import BackButton from "@/components/ui/BackButton";
import DiaryPad from "@/components/DiaryPad";

export const metadata = {
  title: "Diary · Ink",
  description:
    "Write a few sentences in Chinese. Mò Mò reads it back like a friend — small nudges, no grading.",
};

export default function DiaryPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 sm:py-14">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>
      <div className="text-[11px] uppercase tracking-[0.22em] text-plum font-bold mb-2">
        Diary
      </div>
      <h1 className="text-3xl sm:text-[40px] font-extrabold tracking-tight leading-tight mb-3">
        A few sentences. Nothing more.
      </h1>
      <p className="text-muted-foreground leading-relaxed max-w-xl mb-8">
        Write whatever&apos;s on your mind today, in Chinese. Mò Mò reads it
        like a friend — points to one or two phrases you could say more
        naturally, then writes back. No score. No streak.
      </p>

      <DiaryPad />
    </div>
  );
}
