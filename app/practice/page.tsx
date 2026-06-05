import PracticeBoard from "@/components/PracticeBoard";

export const metadata = {
  title: "Practice · Ink",
  description: "Start from your mistake bank, browse vocab, review due cards.",
};

/**
 * /practice — rebuilt to the user's sketch: a dark "Start practice"
 * hero (starts from the mistake bank), three function buttons (词汇 /
 * 错题本 / 复习 / 声调), and a line chart of recent mistakes. All the
 * state-driven bits live in the client PracticeBoard.
 */
export default function PracticeHub() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 sm:px-6 pt-4 sm:pt-6 pb-28 md:pb-12 fade-up">
      <PracticeBoard />
    </div>
  );
}
