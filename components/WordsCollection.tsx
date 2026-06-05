"use client";

import { useState } from "react";
import { useProgress, read } from "@/lib/progress";
import { allWords } from "@/lib/all-words";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { speak } from "@/lib/speak";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Word } from "@/lib/curriculum";
import { Volume2 } from "lucide-react";

type Strength = "fresh" | "learning" | "known" | "mastered";

function strengthOf(state: { rating: string; reps: number } | undefined): Strength {
  if (!state) return "fresh";
  if (state.rating !== "good") return "learning";
  if (state.reps >= 3) return "mastered";
  if (state.reps >= 1) return "known";
  return "learning";
}

const STRENGTH_STYLES: Record<Strength, string> = {
  fresh: "bg-muted/40 text-muted-foreground/60 border-border",
  learning: "bg-apricot-soft text-apricot-deep border-apricot/30",
  known: "bg-cinnabar-soft text-cinnabar-deep border-cinnabar/30",
  mastered: "bg-cinnabar text-white border-cinnabar-deep",
};

const STRENGTH_LABELS: Record<Strength, string> = {
  fresh: "未见",
  learning: "新学",
  known: "已会",
  mastered: "熟练",
};

export default function WordsCollection() {
  const [filter, setFilter] = useState<"all" | "known" | "learning">("all");
  const [active, setActive] = useState<Word | null>(null);

  const counts = useProgress(() => {
    const p = read();
    const totalSeen = Object.keys(p.words).length;
    const known = Object.values(p.words).filter(
      (w) => w.rating === "good" && w.reps >= 1,
    ).length;
    const mastered = Object.values(p.words).filter(
      (w) => w.rating === "good" && w.reps >= 3,
    ).length;
    return { totalSeen, known, mastered };
  });

  // Build the grid: every word from curriculum + decks, with their state.
  const items = useProgress(() => {
    const p = read();
    return Array.from(allWords().values()).map((w) => ({
      word: w,
      strength: strengthOf(p.words[w.hanzi]),
    }));
  });

  const visible = items.filter((it) => {
    if (filter === "known")
      return it.strength === "known" || it.strength === "mastered";
    if (filter === "learning") return it.strength === "learning";
    return true;
  });

  // Sort: known/mastered first, then learning, then fresh
  const order: Strength[] = ["mastered", "known", "learning", "fresh"];
  visible.sort(
    (a, b) => order.indexOf(a.strength) - order.indexOf(b.strength),
  );

  return (
    <div>
      {/* Counters */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <Stat label="Total seen" value={counts.totalSeen} accent="bg-apricot" />
        <Stat label="Known" value={counts.known} accent="bg-cinnabar" />
        <Stat label="Mastered" value={counts.mastered} accent="bg-jade" />
      </div>

      {/* Filter tabs */}
      <div className="inline-flex items-center gap-1 rounded-full bg-muted p-1 mb-6">
        {(
          [
            { id: "all", label: `All (${items.length})` },
            { id: "learning", label: `Learning (${counts.totalSeen - counts.known})` },
            { id: "known", label: `Known (${counts.known})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={`px-3 h-7 rounded-full text-[13px] font-semibold transition-colors ${
              filter === t.id
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5">
        {visible.map((it, i) => (
          <button
            key={it.word.hanzi}
            onClick={() => {
              setActive(it.word);
              speak(it.word.hanzi);
            }}
            title={`${it.word.hanzi} · ${it.word.pinyin} · ${it.word.english}`}
            style={{ animationDelay: `${Math.min(i, 60) * 8}ms` }}
            className={`fade-up aspect-square rounded-xl border font-hanzi text-base sm:text-lg font-semibold flex items-center justify-center hover:scale-110 hover:z-10 transition-transform relative ${STRENGTH_STYLES[it.strength]}`}
          >
            {it.word.hanzi.length > 1 ? it.word.hanzi[0] : it.word.hanzi}
          </button>
        ))}
      </div>

      {/* Word detail panel */}
      <div className="mt-6 min-h-[100px]">
        {active ? (
          <Card className="p-5 fade-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-hanzi text-3xl mb-1.5">{active.hanzi}</div>
                <div className="mb-1">
                  <TonedPinyin pinyin={active.pinyin} />
                </div>
                <div className="text-sm text-muted-foreground">{active.english}</div>
                {active.example && (
                  <div className="mt-3 pt-3 border-t border-border">
                    <div className="font-hanzi text-base mb-0.5">
                      {active.example.hanzi}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {active.example.english}
                    </div>
                  </div>
                )}
              </div>
              <Button
                variant="cinnabar"
                size="sm"
                onClick={() => speak(active.hanzi)}
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden />
                Listen
              </Button>
            </div>
          </Card>
        ) : (
          <div className="text-sm text-muted-foreground text-center py-6">
            Tap any tile to hear it.
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-6 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
        <span className="uppercase tracking-[0.18em]">Strength</span>
        {(Object.keys(STRENGTH_STYLES) as Strength[]).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span
              className={`inline-block w-3 h-3 rounded-lg border ${STRENGTH_STYLES[s]}`}
            />
            {STRENGTH_LABELS[s]}
          </span>
        ))}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="text-3xl font-extrabold tabular-nums leading-none mb-2">
        {value}
      </div>
      <div className="flex items-center gap-2">
        <span className={`w-6 h-[3px] rounded-full ${accent}`} />
        <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          {label}
        </span>
      </div>
    </div>
  );
}

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span>
      {parts.map((p, i) => (
        <span
          key={i}
          style={{ color: toneColor(p.tone) }}
          className="font-medium"
        >
          {p.syllable}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
