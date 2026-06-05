"use client";

import { useMemo } from "react";

type Mood = "happy" | "curious" | "thinking" | "sleepy" | "playful";

type Correction = {
  span: string;
  suggestion: string;
  note: string;
};

type PickedWord = {
  hanzi: string;
  pinyin: string;
  en: string;
};

export type DiaryReplyData = {
  raw_text: string;
  reply: { hanzi: string; pinyin: string; en: string; mood: Mood };
  corrections: Correction[];
  picked_word: PickedWord | null;
};

const MOOD_TINT: Record<Mood, string> = {
  happy: "var(--jade)",
  curious: "var(--sky)",
  thinking: "var(--plum)",
  sleepy: "var(--muted-foreground)",
  playful: "var(--cinnabar)",
};

type Segment =
  | { kind: "text"; text: string }
  | { kind: "mark"; text: string; idx: number };

// Split the user's text into plain segments and highlighted spans.
// We greedily match each correction's `span` against the text, in order,
// and skip ones we can't find (defensive — the API already filters these).
function segmentize(text: string, corrections: Correction[]): Segment[] {
  if (corrections.length === 0) return [{ kind: "text", text }];
  const segments: Segment[] = [];
  let cursor = 0;
  // Find each correction's first occurrence at or after the cursor, to avoid
  // re-marking the same span and to keep the order roughly source-order.
  corrections.forEach((c, i) => {
    const idx = text.indexOf(c.span, cursor);
    if (idx < 0) return;
    if (idx > cursor) segments.push({ kind: "text", text: text.slice(cursor, idx) });
    segments.push({ kind: "mark", text: c.span, idx: i });
    cursor = idx + c.span.length;
  });
  if (cursor < text.length) segments.push({ kind: "text", text: text.slice(cursor) });
  return segments;
}

export default function DiaryReply({ data }: { data: DiaryReplyData }) {
  const { raw_text, reply, corrections, picked_word } = data;
  const segments = useMemo(
    () => segmentize(raw_text, corrections),
    [raw_text, corrections],
  );
  const tint = MOOD_TINT[reply.mood] ?? MOOD_TINT.curious;

  return (
    <div className="space-y-6">
      {/* The user's text, with wavy underlines on flagged spans */}
      <div className="font-hanzi text-lg sm:text-xl leading-[34px] text-foreground/90 whitespace-pre-wrap">
        {segments.map((s, i) =>
          s.kind === "text" ? (
            <span key={i}>{s.text}</span>
          ) : (
            <mark
              key={i}
              className="bg-transparent text-foreground decoration-wavy decoration-cinnabar underline underline-offset-[6px] decoration-2"
            >
              {s.text}
            </mark>
          ),
        )}
      </div>

      {/* Pointwise corrections */}
      {corrections.length > 0 && (
        <ul className="space-y-3">
          {corrections.map((c, i) => (
            <li
              key={i}
              className="rounded-2xl border border-foreground/10 bg-cinnabar-soft/40 px-4 py-3"
            >
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-hanzi text-muted-foreground line-through decoration-cinnabar/60">
                  {c.span}
                </span>
                <span className="text-muted-foreground text-sm">→</span>
                <span className="font-hanzi text-foreground font-semibold">
                  {c.suggestion}
                </span>
              </div>
              {c.note && (
                <div className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  {c.note}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Mò Mò's reply — a letter back, not a grade */}
      <div
        className="rounded-2xl border border-foreground/10 px-4 py-4"
        style={{
          background: `color-mix(in oklab, ${tint} 10%, var(--background))`,
        }}
      >
        <div className="flex items-baseline gap-2 mb-1">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full"
            style={{ background: tint }}
            aria-hidden
          />
          <span
            className="text-[10px] uppercase tracking-[0.22em] font-semibold"
            style={{ color: tint }}
          >
            墨墨
          </span>
        </div>
        <div className="font-hanzi text-lg leading-[30px] text-foreground/90">
          {reply.hanzi}
        </div>
        {reply.pinyin && (
          <div className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            {reply.pinyin}
          </div>
        )}
        {reply.en && (
          <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed italic">
            {reply.en}
          </div>
        )}
      </div>

      {/* Optional vocab pick */}
      {picked_word && (
        <div className="rounded-2xl border border-foreground/10 bg-plum-soft/30 px-4 py-3">
          <div className="text-[10px] uppercase tracking-[0.22em] text-plum font-semibold mb-1">
            想收进卡组吗？
          </div>
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="font-hanzi text-2xl font-semibold">
              {picked_word.hanzi}
            </span>
            <span className="text-sm text-muted-foreground">
              {picked_word.pinyin}
            </span>
            <span className="text-sm text-foreground/80">
              · {picked_word.en}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
