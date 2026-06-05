"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { decks } from "@/lib/hsk-decks";
import { getDeviceId, getDisplayName, setDisplayName } from "@/lib/device";
import { getSupabase, isSupabaseConfigured, type Submission } from "@/lib/supabase";
import {
  saveRun,
  saveBadge,
  fakeStandingsFor,
  todayKey,
} from "@/lib/daily-challenge";

type Stage = "intro" | "review" | "uploading" | "scoring" | "done" | "error";

function dailyRng(seed: string): () => number {
  let s = 0;
  for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    s = (s * 1103515245 + 12345) >>> 0;
    return s / 0xffffffff;
  };
}

function dailyTarget(level: number): { hanzi: string; pinyin: string; english: string } {
  const pool = decks.find((d) => d.hsk === level)?.words ?? decks[0].words;
  const rng = dailyRng(`${todayKey()}-${level}-writing`);
  const word = pool[Math.floor(rng() * pool.length)];
  // Pick a single character from the word (often first) to keep the brush task focused.
  const idx = Math.floor(rng() * word.hanzi.length);
  const hanzi = word.hanzi[idx] ?? word.hanzi[0];
  return { hanzi, pinyin: word.pinyin, english: word.english };
}

export default function WritingChallenge({
  level = 1,
  onComplete,
}: {
  level?: 1 | 2 | 3 | 4;
  onComplete?: (score: number) => void;
}) {
  const target = useMemo(() => dailyTarget(level), [level]);

  const [stage, setStage] = useState<Stage>("intro");
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const startedAt = useRef(Date.now());
  const savedRun = useRef(false);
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

  // Persist run + maybe badge once we have a final score
  useEffect(() => {
    if (stage !== "done" || !submission || savedRun.current) return;
    const score = submission.score ?? 0;
    savedRun.current = true;
    const date = todayKey();
    const elapsedMs = Date.now() - startedAt.current;
    saveRun({
      date,
      type: "writing",
      level,
      score,
      accuracy: score / 100,
      elapsedMs,
      completedAt: Date.now(),
    });
    const standings = fakeStandingsFor(date, level, "writing");
    const combined = [...standings, { name: "you", score }].sort(
      (a, b) => b.score - a.score,
    );
    const rank = combined.findIndex((s) => s.name === "you") + 1;
    if (rank >= 1 && rank <= 3) {
      saveBadge({
        date,
        type: "writing",
        level,
        rank: rank as 1 | 2 | 3,
        score,
      });
    }
    onComplete?.(score);
  }, [stage, submission, level, onComplete]);

  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-border bg-background p-6">
        <div className="font-hanzi text-3xl text-plum mb-2">设</div>
        <h3 className="font-extrabold mb-1">写作挑战需要后端</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          The writing challenge needs the Supabase backend configured. Set{" "}
          <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          and{" "}
          <code className="font-mono text-[11px]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          in <code className="font-mono text-[11px]">.env.local</code>.
        </p>
      </div>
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
    const path = `${target.hanzi}/${deviceId}-${Date.now()}.${fileExt}`;

    const { error: uploadErr } = await supabase.storage
      .from("handwriting")
      .upload(path, file, { upsert: false, contentType: file.type });
    if (uploadErr) {
      setError(`Upload failed: ${uploadErr.message}`);
      setStage("error");
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("handwriting").getPublicUrl(path);

    setProgress("Saving submission…");
    const { data: row, error: insertErr } = await supabase
      .from("submissions")
      .insert({
        hanzi: target.hanzi,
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

    setStage("scoring");
    setProgress("Asking the calligraphy judge…");
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          submissionId: row.id,
          imageUrl: publicUrl,
          hanzi: target.hanzi,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Scoring failed.");
        setStage("error");
        return;
      }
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

  // ---------- Renders ----------

  if (stage === "done" && submission) {
    return <ResultView submission={submission} level={level} target={target} />;
  }

  if (stage === "uploading" || stage === "scoring") {
    return (
      <div className="rounded-2xl border border-border bg-background p-10 text-center fade-up">
        <div className="font-hanzi text-5xl mb-4 text-plum">墨</div>
        <h3 className="text-lg font-semibold mb-2">{progress}</h3>
        <p className="text-sm text-muted-foreground">
          {stage === "scoring" ? "Usually a few seconds." : "Almost there."}
        </p>
      </div>
    );
  }

  return (
    <div className="fade-in space-y-5">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
          Today · HSK {level} · 写作
        </div>
      </div>

      {/* Prompt */}
      <div className="rounded-2xl border border-border bg-plum-soft/40 p-6 text-center">
        <div className="text-[11px] uppercase tracking-[0.18em] text-plum font-bold mb-2">
          Write this character on paper
        </div>
        <div
          className="font-hanzi text-[120px] sm:text-[160px] leading-[0.95] text-foreground mb-2"
          style={{ fontWeight: 600 }}
        >
          {target.hanzi}
        </div>
        <div className="text-sm text-muted-foreground tracking-wide">
          {target.pinyin} · {target.english}
        </div>
      </div>

      {/* Photo */}
      <div className="rounded-2xl border border-border bg-background p-5">
        <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-3">
          Your photo
        </label>
        {preview ? (
          <div className="space-y-3">
            <div className="rounded-lg overflow-hidden border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Preview"
                className="w-full h-auto max-h-80 object-contain"
              />
            </div>
            <button
              onClick={() => setFile(null)}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 font-semibold"
            >
              Retake
            </button>
          </div>
        ) : (
          <>
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full rounded-lg border-2 border-dashed border-border p-10 hover:border-foreground/30 transition-colors text-center"
            >
              <div className="font-hanzi text-4xl mb-2 text-muted-foreground">拍</div>
              <p className="text-sm font-medium">Take or choose a photo</p>
              <p className="text-xs text-muted-foreground mt-1">
                Pen on white paper, up to 5MB.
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
          </>
        )}
      </div>

      {/* Name */}
      <div className="rounded-2xl border border-border bg-background p-5">
        <label className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-3">
          Display name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 32))}
          placeholder="排行榜上怎么显示你"
          className="w-full px-4 py-2 rounded-xl border border-border bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
      </div>

      {error && (
        <div className="rounded-xl bg-cinnabar-soft text-cinnabar-deep text-sm px-4 py-3">
          {error}
        </div>
      )}

      <button
        onClick={submit}
        disabled={!file || !name}
        className="w-full inline-flex items-center justify-center h-12 px-6 rounded-full bg-foreground text-background text-[15px] font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.97] transition-all"
      >
        Submit for scoring →
      </button>
    </div>
  );
}

function ResultView({
  submission,
  level,
  target,
}: {
  submission: Submission;
  level: number;
  target: { hanzi: string; pinyin: string; english: string };
}) {
  const score = submission.score ?? 0;
  const date = todayKey();
  const standings = fakeStandingsFor(date, level, "writing");
  const combined = [...standings, { name: "you", score }].sort(
    (a, b) => b.score - a.score,
  );
  const myRank = combined.findIndex((s) => s.name === "you") + 1;

  return (
    <div className="fade-up">
      <div className="text-[11px] uppercase tracking-[0.22em] text-jade-deep font-bold mb-3">
        Done · 完成
      </div>
      <div className="flex items-end gap-6 mb-5">
        <div>
          <div className="text-6xl font-extrabold tracking-tight tabular-nums leading-none">
            {score}
          </div>
          <div className="text-xs text-muted-foreground mt-1.5 uppercase tracking-[0.16em]">
            your score
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          {target.hanzi} · {target.pinyin}
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 mb-5">
        <Sub label="Recognition" value={submission.score_recognition ?? 0} />
        <Sub label="Balance" value={submission.score_balance ?? 0} />
        <Sub label="Strokes" value={submission.score_strokes ?? 0} />
      </div>

      {submission.image_url && (
        <div className="rounded-2xl overflow-hidden border border-border mb-5 bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={submission.image_url}
            alt={target.hanzi}
            className="w-full max-h-80 object-contain"
          />
        </div>
      )}

      {submission.feedback && (
        <div className="rounded-2xl bg-plum-soft/40 border border-border px-4 py-3 mb-5 text-sm leading-relaxed">
          <span className="font-hanzi text-plum mr-1">墨</span>
          {submission.feedback}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-background p-4 mb-5">
        <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-3">
          Today · HSK {level} · Writing
        </div>
        <ol className="space-y-2">
          {combined.slice(0, 5).map((s, idx) => {
            const isYou = s.name === "you";
            const rank = idx + 1;
            return (
              <li
                key={`${s.name}-${idx}`}
                className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                  isYou ? "bg-plum-soft/60" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`grid place-items-center w-7 h-7 rounded-xl text-[12px] font-bold ${
                      rank === 1
                        ? "bg-cinnabar text-white"
                        : rank === 2
                          ? "bg-jade text-white"
                          : rank === 3
                            ? "bg-sky text-white"
                            : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {rank}
                  </span>
                  <span className="text-sm font-semibold">
                    {isYou ? "你" : s.name}
                  </span>
                </div>
                <span className="text-sm font-bold tabular-nums">{s.score}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {myRank <= 3 ? (
        <div className="rounded-2xl border-2 border-plum bg-plum-soft/40 p-4 flex items-center gap-3">
          <span className="text-3xl">
            {myRank === 1 ? "金" : myRank === 2 ? "银" : "铜"}
          </span>
          <div>
            <div className="font-extrabold text-base">
              {myRank === 1 ? "今日金牌" : myRank === 2 ? "今日银牌" : "今日铜牌"}
            </div>
            <div className="text-xs text-muted-foreground">
              HSK {level} · 写作挑战 · saved to your medal cabinet
            </div>
          </div>
        </div>
      ) : (
        <div className="text-sm text-muted-foreground">
          前 3 名才有奖章。今天榜首 {combined[0].score} 分。
        </div>
      )}
    </div>
  );
}

function Sub({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-background border border-border px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">
        {label}
      </div>
      <div className="flex items-baseline justify-between">
        <div className="text-xl font-extrabold tabular-nums leading-none">{value}</div>
        <div className="h-1 w-16 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-plum transition-all duration-700"
            style={{ width: `${value}%` }}
          />
        </div>
      </div>
    </div>
  );
}
