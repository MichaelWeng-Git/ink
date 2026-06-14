import WritingPractice from "@/components/WritingPractice";

export const metadata = {
  title: "Writing · Ink",
  description: "Trace characters stroke by stroke, organized by unit.",
};

export default function WritePracticePage() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 sm:px-6 pt-4 sm:pt-6 pb-28 md:pb-12">
      <WritingPractice />
    </div>
  );
}
