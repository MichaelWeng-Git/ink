import { notFound } from "next/navigation";
import BackButton from "@/components/ui/BackButton";
import { decks, getDeck } from "@/lib/hsk-decks";
import DeckStudy from "@/components/DeckStudy";

export function generateStaticParams() {
  return decks.map((d) => ({ id: d.id }));
}

export default async function DeckPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const deck = getDeck(id);
  if (!deck) notFound();

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/decks" label="Back" variant="pill" />
      </div>

      <header className="mb-8">
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
          HSK {deck.hsk} · {deck.words.length} WORDS
        </div>
        <h1 className="text-3xl font-semibold tracking-tight mb-2">
          {deck.title}
        </h1>
        <p className="text-muted-foreground">{deck.blurb}</p>
      </header>

      <DeckStudy deck={deck} />
    </div>
  );
}
