"use client";

import { useEffect, useMemo, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import { getDeviceId } from "@/lib/device";
import { readPlacement } from "@/lib/placement";
import { read as readProgress } from "@/lib/progress";
import { findWord } from "@/lib/all-words";

type Mood = "happy" | "curious" | "thinking" | "sleepy" | "playful";

type Vocab = { hanzi: string; pinyin: string; english: string };

type Entry = {
  id?: string;
  day: string;
  hsk_level: number;
  hanzi: string;
  pinyin: string;
  english: string;
  mood: Mood;
  vocab_used: Vocab[];
  tiny_detail: string | null;
};

const MOOD_LABEL: Record<Mood, { zh: string; en: string }> = {
  happy: { zh: "开心", en: "Happy" },
  curious: { zh: "好奇", en: "Curious" },
  thinking: { zh: "在想", en: "Thinking" },
  sleepy: { zh: "困了", en: "Sleepy" },
  playful: { zh: "调皮", en: "Playful" },
};

function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Pull the user's most-recently-touched words from localStorage progress, with
// hanzi → vocab lookup against the shipped HSK word list. This is the seed
// Mò Mò weaves into today's diary.
function gatherRecentWords(limit = 18): Vocab[] {
  if (typeof window === "undefined") return [];
  try {
    const p = readProgress();
    const entries = Object.entries(p.words ?? {});
    entries.sort((a, b) => (b[1].ts ?? 0) - (a[1].ts ?? 0));
    const out: Vocab[] = [];
    for (const [hanzi] of entries.slice(0, limit * 2)) {
      const w = findWord(hanzi);
      if (w) out.push({ hanzi: w.hanzi, pinyin: w.pinyin, english: w.english });
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

type Status = "loading" | "ready" | "writing" | "error";

export default function MomoDiary() {
  const [day] = useState(() => localDay());
  const [status, setStatus] = useState<Status>("loading");
  const [entry, setEntry] = useState<Entry | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hsk, setHsk] = useState(1);

  // Mount: try to fetch today's entry; if not there, ask Mò Mò to write it.
  useEffect(() => {
    const deviceId = getDeviceId();
    if (!deviceId) {
      setStatus("error");
      setErrorMsg("No device id — try a regular browser tab.");
      return;
    }
    const placement = readPlacement().unlocked;
    setHsk(placement);

    let cancelled = false;

    async function load() {
      try {
        // First, check if today's entry already exists.
        const getRes = await fetch(
          `/api/momo/diary?deviceId=${encodeURIComponent(deviceId)}&day=${day}`,
        );
        const getJson = await getRes.json();
        if (cancelled) return;
        if (getJson?.entry) {
          setEntry(getJson.entry);
          setStatus("ready");
          return;
        }

        // Not there yet — ask Mò Mò to write it now.
        setStatus("writing");
        const recentWords = gatherRecentWords();
        const postRes = await fetch("/api/momo/diary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deviceId,
            day,
            hskLevel: placement,
            recentWords,
          }),
        });
        const postJson = await postRes.json();
        if (cancelled) return;
        if (!postRes.ok) throw new Error(postJson?.error ?? "Mò Mò got shy.");
        setEntry(postJson.entry);
        setStatus("ready");
      } catch (e) {
        if (cancelled) return;
        setErrorMsg(e instanceof Error ? e.message : "Something went wrong.");
        setStatus("error");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [day]);

  const moodLabel = entry ? MOOD_LABEL[entry.mood] : null;

  // For tap-to-define: split the entry hanzi into a sequence of (token, vocab?)
  // pairs. We only mark words that Mò Mò explicitly used (came back in vocab_used).
  const tokens = useMemo(() => {
    if (!entry) return [] as Array<{ char: string; vocab?: Vocab }>;
    const text = entry.hanzi;
    const marks: Array<{ char: string; vocab?: Vocab }> = [];
    let i = 0;
    while (i < text.length) {
      let matched: Vocab | undefined;
      for (const v of entry.vocab_used) {
        if (v.hanzi && text.startsWith(v.hanzi, i)) {
          matched = v;
          break;
        }
      }
      if (matched) {
        marks.push({ char: matched.hanzi, vocab: matched });
        i += matched.hanzi.length;
      } else {
        marks.push({ char: text[i] });
        i += 1;
      }
    }
    return marks;
  }, [entry]);

  return (
    <div className="space-y-6">
      {/* The page — Mò Mò's hand */}
      <div
        className="relative rounded-3xl border border-foreground/10 overflow-hidden"
        style={{
          background:
            "color-mix(in oklab, var(--breeze-soft) 60%, var(--surface))",
        }}
      >
        {/* Day strip */}
        <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-3 border-b border-foreground/10">
          <div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-semibold">
              {day}
            </div>
            <div className="text-xs text-breeze-deep font-bold tracking-wide mt-0.5">
              {entry?.tiny_detail
                ? `墨墨注意到了 · noticed: ${entry.tiny_detail}`
                : "墨墨在写…"}
            </div>
          </div>
          <div className="shrink-0 -my-1">
            <InkBuddy
              size={64}
              mood={entry?.mood ?? (status === "writing" ? "thinking" : "idle")}
              tint="var(--breeze)"
            />
          </div>
        </div>

        {/* The diary body */}
        <div className="px-6 py-7 sm:px-8 sm:py-9">
          {status === "loading" || status === "writing" ? (
            <div className="min-h-[140px] flex items-center justify-center text-center">
              <div>
                <div className="font-hanzi text-3xl text-foreground/30 mb-2 spring">
                  …
                </div>
                <div className="text-xs text-muted-foreground italic">
                  {status === "writing"
                    ? "墨墨正在写今天的几句话"
                    : "Opening Mò Mò's page…"}
                </div>
              </div>
            </div>
          ) : entry ? (
            <>
              <p className="font-hanzi text-2xl sm:text-[28px] leading-[44px] text-foreground/95 whitespace-pre-wrap">
                {tokens.map((t, i) =>
                  t.vocab ? (
                    <DiaryWord key={i} vocab={t.vocab} />
                  ) : (
                    <span key={i}>{t.char}</span>
                  ),
                )}
              </p>
              <div className="text-sm text-muted-foreground mt-4 leading-relaxed">
                {entry.pinyin}
              </div>
              <div className="text-sm text-foreground/70 italic mt-1.5 leading-relaxed">
                {entry.english}
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground italic">
              {errorMsg ?? "Mò Mò is quiet today."}
            </div>
          )}
        </div>

        {/* Mood + vocab footer */}
        {entry && (
          <div className="px-6 pb-5 sm:px-8 flex items-center justify-between gap-3 flex-wrap">
            {moodLabel && (
              <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-breeze-deep font-bold">
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full"
                  style={{ background: "var(--breeze)" }}
                />
                {moodLabel.zh} · {moodLabel.en}
              </div>
            )}
            <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-semibold">
              HSK {entry.hsk_level} · {entry.vocab_used.length}{" "}
              {entry.vocab_used.length === 1 ? "word" : "words"} from your deck
            </div>
          </div>
        )}
      </div>

      {/* Words Mò Mò pulled from your deck */}
      {entry && entry.vocab_used.length > 0 && (
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-3">
            Words Mò Mò used today (from your deck)
          </div>
          <ul className="flex flex-wrap gap-2">
            {entry.vocab_used.map((v) => (
              <li
                key={v.hanzi}
                className="inline-flex items-baseline gap-2 rounded-full border border-border bg-surface/60 px-3 py-1.5"
              >
                <span className="font-hanzi text-base text-foreground" style={{ fontWeight: 600 }}>
                  {v.hanzi}
                </span>
                <span className="text-[11px] text-muted-foreground">{v.pinyin}</span>
                <span className="text-[11px] text-foreground/70">· {v.english}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Cold-start hint */}
      {entry && entry.vocab_used.length === 0 && status === "ready" && (
        <div className="rounded-2xl border border-dashed border-border bg-surface/40 px-4 py-3 text-xs text-muted-foreground leading-relaxed">
          Mò Mò didn&apos;t use any of your words today — your deck is still
          warming up. Study a few cards, and tomorrow&apos;s entry will start
          weaving them in.
        </div>
      )}

      {status === "error" && errorMsg && (
        <div
          className="rounded-2xl border px-4 py-3 text-sm"
          style={{
            color: "var(--tone-4)",
            borderColor:
              "color-mix(in oklab, var(--tone-4) 30%, transparent)",
            background:
              "color-mix(in oklab, var(--tone-4) 6%, transparent)",
          }}
        >
          {errorMsg}
        </div>
      )}
    </div>
  );
}

// A single word inside Mò Mò's entry — tap to peek at the gloss. No popover
// library, just a press-to-reveal inline chip so the page stays calm.
function DiaryWord({ vocab }: { vocab: Vocab }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block align-baseline">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="font-hanzi underline decoration-breeze decoration-2 underline-offset-[6px] decoration-dotted hover:decoration-solid focus-visible:outline-none"
        style={{ color: "var(--foreground)" }}
      >
        {vocab.hanzi}
      </button>
      {open && (
        <span
          className="absolute z-10 left-1/2 -translate-x-1/2 mt-1 top-full min-w-[120px] rounded-xl border border-border bg-surface px-3 py-2 shadow-lg fade-in text-left"
          style={{ whiteSpace: "nowrap" }}
        >
          <span className="block text-[11px] text-muted-foreground">
            {vocab.pinyin}
          </span>
          <span className="block text-xs text-foreground">{vocab.english}</span>
        </span>
      )}
    </span>
  );
}
