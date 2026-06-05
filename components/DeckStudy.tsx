"use client";

import { useCallback, useEffect, useState } from "react";
import type { Deck } from "@/lib/hsk-decks";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs";
import { StrokeViewer } from "@/components/StrokeViewer";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { rateWord, useProgress, read } from "@/lib/progress";
import { speak } from "@/lib/speak";
import { Volume2 } from "lucide-react";


function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="text-lg sm:text-xl tracking-wide">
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

const STORAGE_KEY = (id: string) => `mandarin.deck.${id}.index`;

export default function DeckStudy({ deck }: { deck: Deck }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [tab, setTab] = useState("card");

  // Track how many words in this deck the user has marked good
  const goodCount = useProgress(() => {
    const p = read();
    return deck.words.filter((w) => p.words[w.hanzi]?.rating === "good").length;
  });

  const word = deck.words[index];
  const total = deck.words.length;
  const progress = ((index + 1) / total) * 100;

  // Resume position
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY(deck.id));
      if (saved) {
        const i = Number(saved);
        if (Number.isFinite(i) && i >= 0 && i < total) setIndex(i);
      }
    } catch {}
  }, [deck.id, total]);

  // Save position
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY(deck.id), String(index));
    } catch {}
  }, [deck.id, index]);

  const next = useCallback(() => {
    setRevealed(false);
    setTab("card");
    setIndex((i) => Math.min(i + 1, total - 1));
  }, [total]);

  const prev = useCallback(() => {
    setRevealed(false);
    setTab("card");
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const reveal = useCallback(() => setRevealed((r) => !r), []);

  const rate = useCallback(
    (rating: "again" | "good") => {
      rateWord(word.hanzi, rating);
      next();
    },
    [word, next],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        reveal();
      } else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key.toLowerCase() === "p") speak(word.hanzi);
      else if (e.key === "1" && revealed) rate("again");
      else if (e.key === "2" && revealed) rate("good");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, reveal, rate, word, revealed]);

  return (
    <div>
      <div className="flex items-center gap-4 mb-5">
        <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-foreground transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {index + 1} / {total}
        </span>
        <Badge variant="outline" className="text-muted-foreground">
          {goodCount} known
        </Badge>
      </div>

      <Card className="overflow-hidden">
        <Tabs value={tab} onValueChange={setTab} className="flex flex-col">
          <div className="px-5 pt-5 flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="card">Card</TabsTrigger>
              <TabsTrigger value="stroke">笔顺</TabsTrigger>
            </TabsList>
            <Badge variant="cinnabar">HSK {deck.hsk}</Badge>
          </div>

          <TabsContent value="card" className="m-0">
            <div
              key={index}
              onClick={reveal}
              className="cursor-pointer select-none px-6 py-12 sm:px-12 sm:py-16 text-center fade-up"
            >
              <div
                className="font-hanzi leading-none mb-8 text-foreground"
                style={{
                  fontSize:
                    word.hanzi.length > 2
                      ? "clamp(48px, 9vw, 80px)"
                      : "clamp(64px, 12vw, 112px)",
                  fontWeight: 500,
                }}
              >
                {word.hanzi}
              </div>

              <div
                className={`transition-opacity duration-300 ${
                  revealed ? "opacity-100" : "opacity-0"
                }`}
              >
                <div className="mb-2">
                  <TonedPinyin pinyin={word.pinyin} />
                </div>
                <div className="text-foreground/80 text-base">
                  {word.english}
                </div>
              </div>

              {!revealed && (
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mt-3">
                  Tap to reveal
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="stroke" className="m-0 px-6 py-10 fade-up">
            <StrokeViewer hanzi={word.hanzi} />
          </TabsContent>
        </Tabs>
      </Card>

      <div className="mt-5 flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={prev} disabled={index === 0}>
          ← Previous
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            speak(word.hanzi);
          }}
          aria-label="Play audio"
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden />
          Listen
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={next}
          disabled={index === total - 1}
        >
          Next →
        </Button>
      </div>

      {revealed && (
        <div className="mt-5 fade-in">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2 text-center">
            How did that feel?
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => rate("again")}
              className="w-full"
            >
              Again
            </Button>
            <Button
              variant="default"
              size="md"
              onClick={() => rate("good")}
              className="w-full"
            >
              Got it
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
