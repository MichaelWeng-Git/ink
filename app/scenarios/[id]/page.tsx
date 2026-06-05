import { notFound } from "next/navigation";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { scenarios, getScenario } from "@/lib/scenarios";
import ScenarioViewer from "@/components/ScenarioViewer";

export function generateStaticParams() {
  return scenarios.map((s) => ({ id: s.id }));
}

export default async function ScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scenario = getScenario(id);
  if (!scenario) notFound();

  const idx = scenarios.findIndex((s) => s.id === scenario.id);
  const next = scenarios[idx + 1];

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/scenarios" label="Back" variant="pill" />
      </div>

      <header className="mb-8">
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
          HSK {scenario.hsk} · <span className="font-hanzi normal-case tracking-normal">{scenario.chineseTitle}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
          {scenario.title}
        </h1>
        <p className="text-muted-foreground italic">{scenario.setting}</p>
      </header>

      <ScenarioViewer scenario={scenario} />

      {next && (
        <Link
          href={`/scenarios/${next.id}`}
          className="mt-12 block rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-colors text-right"
        >
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
            Next →
          </div>
          <div className="font-bold text-foreground">{next.title}</div>
        </Link>
      )}
    </div>
  );
}
