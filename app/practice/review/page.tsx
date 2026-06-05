import ReviewQueue from "@/components/ReviewQueue";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Review · Ink",
  description: "Today's spaced-repetition queue.",
};

// Stripped per user "still here" — was Badge "Spaced repetition" eyebrow
// + "Today's review." (semibold, not bold enough — user explicitly asked
// "make the title more bold") + editorial paragraph "These are the cards
// your memory is about to drop. Five minutes here beats a fresh lesson
// nine times out of ten." Now: BackButton → extrabold "Review" → queue.
export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 fade-up">
      <div className="mb-4">
        <BackButton fallbackHref="/practice" label="Back" variant="pill" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-6">
        Review
      </h1>
      <ReviewQueue />
    </div>
  );
}
