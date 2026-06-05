import { notFound } from "next/navigation";
import BackButton from "@/components/ui/BackButton";
import { getSupabaseAdmin, type Submission } from "@/lib/supabase";
import SubmissionDetail from "@/components/SubmissionDetail";

export const dynamic = "force-dynamic";

export default async function SubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = getSupabaseAdmin();
  if (!admin) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12">
        <p className="text-sm text-muted-foreground">
          Backend not configured.
        </p>
      </div>
    );
  }

  const { data, error } = await admin
    .from("submissions")
    .select("*")
    .eq("id", id)
    .eq("flagged", false)
    .single();

  if (error || !data) notFound();
  const submission = data as Submission;

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="mb-4">
        <BackButton fallbackHref="/write" label="Back" variant="pill" />
      </div>

      <div className="flex items-center gap-2 mb-3 text-[11px] uppercase tracking-[0.32em] font-bold">
        <span className="text-cinnabar-deep">Score {submission.score ?? "—"}</span>
        <span className="text-muted-foreground">· by {submission.display_name}</span>
      </div>

      <h1 className="font-hanzi text-5xl tracking-tight mb-2">
        {submission.hanzi}
      </h1>
      <p className="text-muted-foreground mb-6 text-sm">
        {new Date(submission.created_at).toLocaleString()}
      </p>

      <SubmissionDetail submission={submission} />
    </div>
  );
}
