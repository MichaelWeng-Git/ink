"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getSupabase, type Submission } from "@/lib/supabase";
import { getDeviceId } from "@/lib/device";

export default function SubmissionDetail({
  submission: initial,
}: {
  submission: Submission;
}) {
  const [s, setS] = useState(initial);
  const [voted, setVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const deviceId = getDeviceId();
    supabase
      .from("votes")
      .select("submission_id")
      .eq("submission_id", s.id)
      .eq("device_id", deviceId)
      .maybeSingle()
      .then(({ data }) => setVoted(!!data));
  }, [s.id]);

  const toggleVote = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const deviceId = getDeviceId();

    if (voted) {
      const { error } = await supabase
        .from("votes")
        .delete()
        .eq("submission_id", s.id)
        .eq("device_id", deviceId);
      if (error) {
        setError(error.message);
      } else {
        setVoted(false);
        setS({ ...s, upvotes: Math.max(0, s.upvotes - 1) });
      }
    } else {
      const { error } = await supabase.from("votes").insert({
        submission_id: s.id,
        device_id: deviceId,
      });
      if (error) {
        setError(error.message);
      } else {
        setVoted(true);
        setS({ ...s, upvotes: s.upvotes + 1 });
      }
    }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={s.image_url}
          alt={s.hanzi}
          className="w-full max-h-[60vh] object-contain bg-muted"
        />
        <div className="p-5 grid grid-cols-3 gap-3 border-t border-border">
          <Stat label="Recognition" value={s.score_recognition} />
          <Stat label="Balance" value={s.score_balance} />
          <Stat label="Strokes" value={s.score_strokes} />
        </div>
        {s.feedback && (
          <div className="p-5 border-t border-border bg-muted/40">
            <p className="text-sm text-foreground/80 leading-relaxed">
              <span className="font-hanzi text-cinnabar mr-2">墨</span>
              {s.feedback}
            </p>
          </div>
        )}
      </Card>

      <div className="flex items-center justify-between">
        <Button
          variant={voted ? "default" : "outline"}
          size="md"
          onClick={toggleVote}
          disabled={busy}
        >
          ▲ {s.upvotes} {voted ? "Upvoted" : "Upvote"}
        </Button>

        <Link
          href={`/write?char=${encodeURIComponent(s.hanzi)}`}
          className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors"
        >
          Beat this score →
        </Link>
      </div>

      {error && (
        <div className="text-sm text-cinnabar">{error}</div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | null }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
        {label}
      </div>
      <div className="font-display text-2xl tabular-nums">{value ?? "—"}</div>
    </div>
  );
}
