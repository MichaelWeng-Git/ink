import BackButton from "@/components/ui/BackButton";
import MomoDiary from "@/components/MomoDiary";

export const metadata = {
  title: "Mò Mò's Diary · Ink",
  description:
    "Your ink-dot creature writes a tiny diary entry every day, using words pulled from your own deck. You're not the student — you're the friend.",
};

export default function MomoDiaryPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 sm:py-14">
      <div className="mb-4">
        <BackButton fallbackHref="/momo" label="Back" variant="pill" />
      </div>

      <header className="mb-8">
        <div className="text-[11px] uppercase tracking-[0.22em] text-breeze-deep font-bold mb-1.5">
          墨墨的日记 · Mò Mò&apos;s diary
        </div>
        <h1 className="text-3xl sm:text-[40px] font-extrabold tracking-tight leading-tight mb-3">
          Today, Mò Mò wrote something.
        </h1>
        <p className="text-muted-foreground leading-relaxed max-w-xl">
          A tiny ink-dot creature lives in your phone. Every day they notice
          something small and write it down — in Chinese, using words you&apos;ve
          been learning. You&apos;re not the student. You&apos;re the friend who
          reads.
        </p>
      </header>

      <MomoDiary />
    </div>
  );
}
