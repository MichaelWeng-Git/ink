"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getSupabase, isSupabaseConfigured, type Submission } from "@/lib/supabase";
import { getDeviceId, getDisplayName, setDisplayName } from "@/lib/device";

const SUGGESTED = ["你好", "我", "学", "汉字", "茶", "马", "好", "爱"];

type Stage = "pick" | "review" | "uploading" | "scoring" | "done" | "error";

export default function WriteUploader({ initialChar }: { initialChar?: string }) {
  const [stage, setStage] = useState<Stage>("pick");
  const [hanzi, setHanzi] = useState(initialChar || "");
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>("");
  const [submission, setSubmission] = useState<Submission | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(getDisplayName());
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!isSupabaseConfigured()) {
    return (
      <Card className="p-8">
        <div className="text-center">
          <div className="font-hanzi text-4xl mb-3">设</div>
          <h2 className="text-lg font-semibold mb-2">Backend not configured.</h2>
          <p className="text-sm text-muted-foreground mb-5">
            The handwriting feature needs a Supabase project. Set{" "}
            <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            and{" "}
            <code className="font-mono text-[11px]">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            in your <code className="font-mono text-[11px]">.env.local</code> and
            run the SQL in <code className="font-mono text-[11px]">supabase/schema.sql</code>.
          </p>
          <p className="text-xs text-muted-foreground">
            You can preview the rest of the site without it.
          </p>
        </div>
      </Card>
    );
  }

  const onFile = (f: File | null) => {
    setError(null);
    if (!f) return setFile(null);
    if (!f.type.startsWith("image/")) {
      setError("That file isn't an image.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError("Image too large — max 5MB.");
      return;
    }
    setFile(f);
    setStage("review");
  };

  const submit = async () => {
    if (!hanzi.trim()) {
      setError("Pick a character first.");
      return;
    }
    if (!name.trim()) {
      setError("Enter a display name.");
      return;
    }
    if (!file) return;

    setError(null);
    setStage("uploading");
    setProgress("Uploading photo…");
    setDisplayName(name);

    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase not available.");
      setStage("error");
      return;
    }

    const deviceId = getDeviceId();
    const fileExt = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${hanzi}/${deviceId}-${Date.now()}.${fileExt}`;

    // 1. upload to storage
    const { error: uploadErr } = await supabase.storage
      .from("handwriting")
      .upload(path, file, {
        upsert: false,
        contentType: file.type,
      });
    if (uploadErr) {
      setError(`Upload failed: ${uploadErr.message}`);
      setStage("error");
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("handwriting").getPublicUrl(path);

    // 2. create row
    setProgress("Saving submission…");
    const { data: row, error: insertErr } = await supabase
      .from("submissions")
      .insert({
        hanzi: hanzi.trim(),
        display_name: name.trim().slice(0, 32),
        image_path: path,
        image_url: publicUrl,
        device_id: deviceId,
      })
      .select()
      .single();

    if (insertErr || !row) {
      setError(insertErr?.message || "Failed to create submission.");
      setStage("error");
      return;
    }

    // 3. ask backend to score
    setStage("scoring");
    setProgress("Asking the calligraphy judge…");
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          submissionId: row.id,
          imageUrl: publicUrl,
          hanzi: hanzi.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Scoring failed.");
        setStage("error");
        return;
      }

      // refetch the row with scores
      const { data: scored } = await supabase
        .from("submissions")
        .select("*")
        .eq("id", row.id)
        .single();
      setSubmission((scored as Submission) ?? row);
      setStage("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error.");
      setStage("error");
    }
  };

  const reset = () => {
    setFile(null);
    setSubmission(null);
    setError(null);
    setStage("pick");
  };

  // ----- Renders -----

  if (stage === "done" && submission) {
    return <ResultCard submission={submission} onReset={reset} />;
  }

  if (stage === "uploading" || stage === "scoring") {
    return (
      <Card className="p-10 text-center fade-up">
        <div className="font-hanzi text-5xl mb-4 text-cinnabar">墨</div>
        <h3 className="text-lg font-semibold mb-2">{progress}</h3>
        <p className="text-sm text-muted-foreground">
          {stage === "scoring"
            ? "This usually takes a few seconds."
            : "Almost there."}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Pick a character */}
      <Card className="p-5">
        <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-3">
          1 · Character
        </label>
        <input
          type="text"
          value={hanzi}
          onChange={(e) => setHanzi(e.target.value.slice(0, 6))}
          placeholder="Type a hanzi or pick below"
          className="w-full font-hanzi text-3xl px-4 py-3 rounded-xl border border-border bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTED.map((c) => (
            <button
              key={c}
              onClick={() => setHanzi(c)}
              className={`px-3 py-1.5 rounded-xl font-hanzi text-lg transition-colors ${
                hanzi === c
                  ? "bg-foreground text-background"
                  : "bg-muted hover:bg-foreground hover:text-background"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </Card>

      {/* 2. Photo */}
      <Card className="p-5">
        <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-3">
          2 · Photo
        </label>
        {preview ? (
          <div className="space-y-3">
            <div className="rounded-lg overflow-hidden border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Preview" className="w-full h-auto max-h-96 object-contain" />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setFile(null)}>
                Retake
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full rounded-lg border-2 border-dashed border-border p-10 hover:border-foreground/30 transition-colors text-center"
            >
              <div className="font-hanzi text-4xl mb-3 text-muted-foreground">
                拍
              </div>
              <p className="text-sm font-medium">Take or choose a photo</p>
              <p className="text-xs text-muted-foreground mt-1">
                Pen on white paper works best. Up to 5 MB.
              </p>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0] ?? null)}
            />
          </div>
        )}
      </Card>

      {/* 3. Name */}
      <Card className="p-5">
        <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-3">
          3 · Display name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 32))}
          placeholder="How you'd like to appear on the leaderboard"
          className="w-full px-4 py-2 rounded-xl border border-border bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
      </Card>

      {error && (
        <div className="rounded-xl bg-cinnabar-soft text-cinnabar text-sm px-4 py-3">
          {error}
        </div>
      )}

      <Button
        variant="default"
        size="lg"
        onClick={submit}
        disabled={!file || !hanzi || !name}
        className="w-full"
      >
        Submit for scoring
      </Button>
    </div>
  );
}

function ResultCard({
  submission,
  onReset,
}: {
  submission: Submission;
  onReset: () => void;
}) {
  const score = submission.score ?? 0;
  const grade =
    score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "E";

  return (
    <Card className="overflow-hidden fade-up">
      <div className="p-6 sm:p-8 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <Badge variant="cinnabar">Scored</Badge>
          <span className="text-xs text-muted-foreground">
            {submission.display_name}
          </span>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="font-display text-6xl font-semibold tabular-nums">
              {score}
            </div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mt-1">
              Grade {grade}
            </div>
          </div>
          <div className="flex-1 space-y-1.5">
            <ScoreBar label="Recognition" value={submission.score_recognition ?? 0} />
            <ScoreBar label="Balance" value={submission.score_balance ?? 0} />
            <ScoreBar label="Strokes" value={submission.score_strokes ?? 0} />
          </div>
        </div>

        {submission.feedback && (
          <p className="mt-5 text-sm text-foreground/80 leading-relaxed">
            <span className="font-hanzi text-cinnabar mr-1">墨</span>
            {submission.feedback}
          </p>
        )}
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={submission.image_url}
        alt={submission.hanzi}
        className="w-full max-h-80 object-contain bg-muted"
      />

      <div className="p-5 flex flex-wrap items-center justify-between gap-3">
        <span className="font-hanzi text-2xl">{submission.hanzi}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onReset}>
            Write another
          </Button>
          <Link
            href="/leaderboard"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
          >
            Leaderboard →
          </Link>
        </div>
      </div>
    </Card>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-0.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-xs tabular-nums">{value}</span>
      </div>
      <div className="h-1 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-foreground transition-all duration-700 ease-out"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
