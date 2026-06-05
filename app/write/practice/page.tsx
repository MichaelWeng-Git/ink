import BackButton from "@/components/ui/BackButton";
import WriteUploader from "@/components/WriteUploader";

export const metadata = {
  title: "Free write · Ink",
  description:
    "Pick a character, write it on paper, snap a photo, and get scored.",
};

export default function WritePracticePage({
  searchParams,
}: {
  searchParams?: Promise<{ char?: string }>;
}) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/write" label="Back" variant="pill" />
      </div>
      <div className="text-[11px] uppercase tracking-[0.22em] text-plum font-bold mb-2">
        Free write · 自由临写
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
        Pen, paper, photo.
      </h1>
      <p className="text-muted-foreground leading-relaxed max-w-2xl mb-8">
        Pick a character. Write it on paper with a real pen. Snap a photo.
        We&apos;ll score the recognition, balance, and stroke quality, and
        post it to the leaderboard.
      </p>

      <WriteUploaderShell searchParams={searchParams} />
    </div>
  );
}

async function WriteUploaderShell({
  searchParams,
}: {
  searchParams?: Promise<{ char?: string }>;
}) {
  const params = (await searchParams) ?? {};
  return <WriteUploader initialChar={params.char ?? ""} />;
}
