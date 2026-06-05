import LensHistoryList from "@/components/LensHistoryList";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Lens history · Ink",
  description: "Every word you've identified through the camera.",
};

export default function LensHistoryPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 sm:py-14">
      <div className="mb-4">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-6">
        Lens history
      </h1>
      <LensHistoryList />
    </div>
  );
}
