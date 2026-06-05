import HanziDex from "@/components/HanziDex";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Hanzi-dex · Ink",
  description:
    "Every character you've learned, in one grid.",
};

// Stripped: bilingual cinnabar eyebrow, "Catch them all." headline,
// "every character is a card / glow / rarer tier" paragraph. The grid
// IS the page — let it speak.
export default function WordsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8 lg:pt-10 pb-12 fade-up">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-6">
        Hanzi
      </h1>
      <HanziDex />
    </div>
  );
}
