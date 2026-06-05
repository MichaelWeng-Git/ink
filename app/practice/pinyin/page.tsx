import ToneDrill from "@/components/ToneDrill";
import PinyinTable from "@/components/PinyinTable";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Pinyin · Ink",
  description: "Hear a syllable, pick the tone.",
};

// Stripped: "PINYIN" Badge eyebrow, editorial headline "Train your ear,
// sixty seconds at a time.", explanatory paragraph. Bottom "Reference"
// section also de-chrome'd — was eyebrow + H2 "The full pinyin chart."
// + a paragraph telling the user it's a chart they can tap. The chart
// is self-explanatory; the words were noise.
export default function PinyinPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 fade-up">
      <div className="mb-4">
        <BackButton fallbackHref="/practice" label="Back" variant="pill" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-6">
        Pinyin
      </h1>

      <ToneDrill />

      <section className="mt-12 pt-8 border-t border-border">
        <h2 className="text-xl font-extrabold tracking-tight mb-4">
          Reference
        </h2>
        <PinyinTable />
      </section>
    </div>
  );
}
