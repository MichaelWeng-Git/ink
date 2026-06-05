"use client";

import { useCallback, useEffect, useState } from "react";
import type { Word } from "@/lib/curriculum";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs";
import { StrokeViewer } from "@/components/StrokeViewer";
import { HandwritingPractice } from "@/components/HandwritingPractice";
import InkSplash from "@/components/InkSplash";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import {
  rateWord,
  setLessonProgress,
  getLessonProgress,
} from "@/lib/progress";
import { speak } from "@/lib/speak";
import { Volume2 } from "lucide-react";


function TonedPinyin({ pinyin, size = "md" }: { pinyin: string; size?: "sm" | "md" | "lg" }) {
  const parts = splitPinyin(pinyin);
  const cls =
    size === "lg"
      ? "text-2xl"
      : size === "sm"
        ? "text-sm"
        : "text-lg";
  return (
    <span className={`${cls} tracking-wide`}>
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

export default function Flashcards({
  words: allWords,
  grade,
  lessonId,
  onboarding = false,
}: {
  words: Word[];
  grade: number;
  lessonId: string;
  onboarding?: boolean;
}) {
  const words = allWords;

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(onboarding);
  const [tab, setTab] = useState("card");
  const [celebrate, setCelebrate] = useState(0);
  const word = words[index] ?? words[0];
  const total = words.length;
  const progress = ((index + 1) / total) * 100;

  // Resume position on mount
  useEffect(() => {
    const saved = getLessonProgress(grade, lessonId);
    if (saved && saved.index < total) {
      setIndex(saved.index);
    }
  }, [grade, lessonId, total]);

  // Persist on every change
  useEffect(() => {
    setLessonProgress(grade, lessonId, index, total);
  }, [grade, lessonId, index, total]);

  const next = useCallback(() => {
    setRevealed(onboarding);
    setTab("card");
    setIndex((i) => Math.min(i + 1, total - 1));
  }, [total, onboarding]);

  const prev = useCallback(() => {
    setRevealed(onboarding);
    setTab("card");
    setIndex((i) => Math.max(i - 1, 0));
  }, [onboarding]);

  const reveal = useCallback(() => setRevealed((r) => !r), []);

  const rate = useCallback(
    (rating: "again" | "good") => {
      rateWord(word.hanzi, rating);
      if (rating === "good") {
        setCelebrate((c) => c + 1);
        setTimeout(() => next(), 360);
      } else {
        next();
      }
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
      } else if (e.key === "ArrowRight") {
        next();
      } else if (e.key === "ArrowLeft") {
        prev();
      } else if (e.key.toLowerCase() === "p") {
        speak(word.hanzi);
      } else if (e.key === "1" && revealed) {
        rate("again");
      } else if (e.key === "2" && revealed) {
        rate("good");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, reveal, rate, word, revealed]);

  // Pre-load voices
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  // Auto-play audio on first card if onboarding
  useEffect(() => {
    if (onboarding && index === 0) {
      const t = setTimeout(() => speak(word.hanzi), 600);
      return () => clearTimeout(t);
    }
  }, [onboarding, index, word]);

  const isLast = index === total - 1;

  return (
    <div>
      {/* Progress + counter */}
      <div className="flex items-center gap-4 mb-5">
        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-breeze transition-all duration-500 ease-out rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {index + 1} / {total}
        </span>
      </div>

      <Card className="overflow-hidden relative">
        {celebrate > 0 && <InkSplash key={celebrate} />}
        <Tabs value={tab} onValueChange={setTab} className="flex flex-col">
          <div className="px-5 pt-5 flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="card">Card</TabsTrigger>
              <TabsTrigger value="stroke">笔顺</TabsTrigger>
              <TabsTrigger value="trace">描</TabsTrigger>
            </TabsList>
            {word.hsk && (
              <Badge variant="outline" className="text-muted-foreground">
                HSK {word.hsk}
              </Badge>
            )}
          </div>

          <TabsContent value="card" className="m-0">
            <div
              key={index}
              onClick={reveal}
              className="cursor-pointer select-none px-8 py-12 sm:px-12 sm:py-16 text-center fade-up"
            >
              <div
                className="font-hanzi leading-none mb-8 text-foreground"
                style={{
                  fontSize:
                    word.hanzi.length > 2
                      ? "clamp(56px, 9vw, 88px)"
                      : "clamp(72px, 12vw, 120px)",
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
                  <TonedPinyin pinyin={word.pinyin} size="lg" />
                </div>
                <div className="text-foreground/80 text-base">
                  {word.english}
                </div>

                {word.example && (
                  <div className="mt-8 mx-auto max-w-md text-left border-t border-border pt-6">
                    <div className="font-hanzi text-xl text-foreground mb-1.5 leading-snug">
                      {word.example.hanzi}
                    </div>
                    <div className="mb-1.5">
                      <TonedPinyin pinyin={word.example.pinyin} size="sm" />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {word.example.english}
                    </div>
                  </div>
                )}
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

          <TabsContent value="trace" className="m-0 px-6 py-10 fade-up">
            <HandwritingPractice key={word.hanzi} hanzi={word.hanzi} />
          </TabsContent>
        </Tabs>
      </Card>

      {/* Controls */}
      <div className="mt-5 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={prev}
          disabled={index === 0}
        >
          ← Previous
        </Button>

        <Button
          variant="cinnabar"
          size="md"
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
          disabled={isLast}
        >
          Next →
        </Button>
      </div>

      {/* SRS rating — appears after reveal */}
      {revealed && (
        <div className="mt-5 fade-in">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2 text-center">
            How did that feel?
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="lg"
              onClick={() => rate("again")}
              className="w-full"
            >
              Again
            </Button>
            <Button
              variant="jade"
              size="lg"
              onClick={() => rate("good")}
              className="w-full"
            >
              Got it
            </Button>
          </div>
        </div>
      )}

      <div className="mt-6 text-center text-[11px] uppercase tracking-[0.18em] text-muted-foreground hidden sm:block">
        Space — flip · ← → navigate · P — listen · 1 / 2 — rate
      </div>
    </div>
  );
}
