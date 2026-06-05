import MistakeBank from "@/components/MistakeBank";

export const metadata = {
  title: "Mistake bank · Ink",
  description: "Every character you've missed, ready to be re-learned.",
};

export default function MistakesPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
      <MistakeBank />
    </div>
  );
}
