import LensCamera from "@/components/LensCamera";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Lens · Ink",
  description: "Point your camera at anything to learn its Chinese name.",
};

export default function LensPage() {
  return (
    <div className="mx-auto max-w-xl px-5 sm:px-6 py-6 pb-24">
      <div className="mb-4">
        <BackButton fallbackHref="/today" label="Back" variant="pill" />
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
        Lens
      </h1>
      <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
        Point at anything — Mò Mò will tell you the Chinese word for it.
      </p>
      <LensCamera />
    </div>
  );
}
