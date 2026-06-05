"use client";

import { useState } from "react";
import type { GrammarPoint } from "@/lib/grammar";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { speak } from "@/lib/speak";


function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span>
      {parts.map((p, i) => (
        <span key={i} style={{ color: toneColor(p.tone) }} className="font-medium">
          {p.syllable}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

export default function GrammarCard({ point }: { point: GrammarPoint }) {
  const [open, setOpen] = useState(false);

  return (
    <Card className="overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-4 p-5 sm:p-6 text-left hover:bg-muted/40 transition-colors"
        aria-expanded={open}
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="grid place-items-center w-12 h-12 rounded-2xl bg-sky-soft shrink-0">
            <span className="font-hanzi text-2xl text-sky-deep font-semibold">
              语
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="sky">Grammar</Badge>
            </div>
            <div className="font-bold text-base sm:text-lg tracking-tight truncate">
              {point.title}
            </div>
          </div>
        </div>
        <span
          className={`text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          ▾
        </span>
      </button>

      {open && (
        <div className="px-5 sm:px-6 pb-6 fade-up">
          <div className="rounded-xl bg-muted px-4 py-3 mb-4 font-mono text-sm text-foreground/80">
            {point.formula}
          </div>
          <p className="text-sm text-foreground/75 leading-relaxed mb-5">
            {point.explanation}
          </p>
          <div className="space-y-3">
            {point.examples.map((ex, i) => (
              <div
                key={i}
                onClick={() => speak(ex.hanzi)}
                className="rounded-xl border border-border bg-surface p-4 cursor-pointer hover:bg-muted/40 transition-colors"
              >
                <div className="font-hanzi text-lg sm:text-xl mb-1 leading-snug">
                  {ex.hanzi}
                </div>
                <div className="mb-1 text-sm">
                  <TonedPinyin pinyin={ex.pinyin} />
                </div>
                <div className="text-sm text-muted-foreground">{ex.english}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
