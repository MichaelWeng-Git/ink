"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import DiaryReply, { type DiaryReplyData } from "@/components/DiaryReply";
import { getDeviceId } from "@/lib/device";
import { readPlacement } from "@/lib/placement";

const PROMPTS = [
  "今天有什么小事？",
  "你看到的第一个东西是什么？",
  "今天吃了什么？好吃吗？",
  "外面天气怎么样？",
  "现在心情如何？一两个词就好。",
  "今天遇到了谁？",
  "有什么让你笑了一下吗？",
  "明天想做什么？",
];

function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dailyPrompt(day: string): string {
  // Stable per-day pick — same prompt all day, different next day.
  let h = 0;
  for (let i = 0; i < day.length; i++) h = (h * 31 + day.charCodeAt(i)) | 0;
  return PROMPTS[Math.abs(h) % PROMPTS.length];
}

type Status = "idle" | "loading" | "submitting" | "done" | "error";

export default function DiaryPad() {
  const [day] = useState(() => localDay());
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [reply, setReply] = useState<DiaryReplyData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hsk, setHsk] = useState(1);
  const [hasExisting, setHasExisting] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const prompt = useMemo(() => dailyPrompt(day), [day]);

  // Pull HSK level and today's existing entry (if any) on mount.
  useEffect(() => {
    setHsk(readPlacement().unlocked);
    const deviceId = getDeviceId();
    if (!deviceId) return;
    let cancelled = false;
    setStatus("loading");
    fetch(`/api/diary?deviceId=${encodeURIComponent(deviceId)}&day=${day}`)
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        const entry = j?.entry;
        if (entry) {
          setText(entry.raw_text ?? "");
          setReply({
            raw_text: entry.raw_text,
            reply: entry.momo_reply,
            corrections: entry.corrections ?? [],
            picked_word: entry.picked_word ?? null,
          });
          setHasExisting(true);
        }
        setStatus("idle");
      })
      .catch(() => !cancelled && setStatus("idle"));
    return () => {
      cancelled = true;
    };
  }, [day]);

  const autoresize = useCallback(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.max(220, ta.scrollHeight)}px`;
  }, []);

  useEffect(() => {
    autoresize();
  }, [text, autoresize]);

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setStatus("submitting");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/diary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          day,
          deviceId: getDeviceId(),
          hskLevel: hsk,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j?.error ?? "Mò Mò got shy.");
      setReply({
        raw_text: j.raw_text,
        reply: j.reply,
        corrections: j.corrections ?? [],
        picked_word: j.picked_word ?? null,
      });
      setHasExisting(true);
      setStatus("done");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Something went wrong.");
      setStatus("error");
    }
  };

  const startOver = () => {
    setReply(null);
    setStatus("idle");
    setErrorMsg(null);
    requestAnimationFrame(() => taRef.current?.focus());
  };

  const wordCount = text.trim().length; // char-count; close enough for hanzi
  const submitting = status === "submitting";

  // Buddy mood mirrors the state of the conversation.
  const buddyMood =
    status === "submitting"
      ? "idle"
      : reply
        ? "happy"
        : text.trim().length > 0
          ? "wink"
          : "idle";

  return (
    <div className="space-y-6">
      {/* The paper */}
      <div
        className="relative rounded-3xl border border-foreground/10 bg-background/60 shadow-[0_2px_24px_-12px_rgba(0,0,0,0.18)] overflow-hidden"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0, transparent 30px, color-mix(in oklab, var(--foreground) 5%, transparent) 30px, color-mix(in oklab, var(--foreground) 5%, transparent) 31px)",
        }}
      >
        {/* Top strip — date + prompt */}
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-3 border-b border-foreground/10 bg-background/40">
          <div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-semibold">
              {day}
            </div>
            <div className="font-hanzi text-base sm:text-lg text-foreground/90 mt-1">
              {prompt}
            </div>
          </div>
          <div className="shrink-0 -mt-1">
            <InkBuddy size={56} mood={buddyMood} tint="var(--plum)" />
          </div>
        </div>

        {/* The writing area */}
        {reply ? (
          <div className="px-6 py-6">
            <DiaryReply data={reply} />
            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                onClick={startOver}
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 font-semibold"
              >
                {hasExisting ? "再改一下今天的" : "再写一遍"}
              </button>
              <div className="text-[11px] text-muted-foreground">
                HSK {hsk} · 今天写了 {reply.raw_text.length} 个字
              </div>
            </div>
          </div>
        ) : (
          <>
            <textarea
              ref={taRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="几句就够。"
              disabled={submitting || status === "loading"}
              className="font-hanzi block w-full resize-none bg-transparent px-6 py-5 text-lg sm:text-xl leading-[30px] outline-none placeholder:text-muted-foreground/60 disabled:opacity-60"
              style={{ minHeight: 220 }}
              maxLength={2000}
            />
            <div className="flex items-center justify-between gap-3 px-6 pb-5">
              <div className="text-[11px] text-muted-foreground">
                {status === "loading"
                  ? "看看你今天写过没…"
                  : `HSK ${hsk} · ${wordCount} 个字`}
              </div>
              <button
                onClick={submit}
                disabled={
                  submitting || status === "loading" || text.trim().length === 0
                }
                className="glass-pill-filled rounded-full h-11 px-6 text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting ? "墨墨在读…" : "交给墨墨"}
              </button>
            </div>
          </>
        )}
      </div>

      {errorMsg && (
        <div
          className="rounded-2xl border px-4 py-3 text-sm"
          style={{
            color: "var(--tone-4)",
            borderColor: "color-mix(in oklab, var(--tone-4) 30%, transparent)",
            background: "color-mix(in oklab, var(--tone-4) 6%, transparent)",
          }}
        >
          {errorMsg}
        </div>
      )}
    </div>
  );
}
