import VocabLevels from "@/components/VocabLevels";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Words · Ink",
  description:
    "HSK levels — your path through Chinese vocabulary.",
};

// Stripped per user direction "make vocab page more clean and simple":
//   - bilingual cinnabar eyebrow "Words · 单词"
//   - "Where you are." headline + paragraph
//   - "Other practice" section (pinyin + write rows duplicate /profile
//     destinations and added 130 lines of color-tinted chrome to a page
//     that's about ONE thing: which HSK level to study)
// Now: BackButton → "Words" title → the level list. That's it.
export default function VocabSection() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 sm:py-14 fade-up">
      <div className="mb-4">
        <BackButton fallbackHref="/practice" label="Back" variant="pill" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-6">
        Words
      </h1>
      <VocabLevels />
    </div>
  );
}
