"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  buildSession,
  recordOutcome,
  type SessionItem,
} from "@/lib/session";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { speak } from "@/lib/speak";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { Volume2 } from "lucide-react";
import InkSplash from "@/components/InkSplash";
import { cn } from "@/lib/utils";

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="text-xl tracking-wide">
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

const KIND_LABEL: Record<SessionItem["kind"], string> = {
  intro: "New word",
  "pick-meaning": "What does it mean?",
  "listen-pick": "Listen and pick",
  "pick-pinyin": "Pick the pinyin",
};

export default function DailySession() {
  const [queue, setQueue] = useState<SessionItem[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const q = buildSession();
    setQueue(q);
  }, []);

  // Auto-play audio when a listen-pick or intro card appears
  useEffect(() => {
    const cur = queue[index];
    if (!cur) return;
    if (cur.kind === "listen-pick" || cur.kind === "intro") {
      const t = setTimeout(() => speak(cur.word.hanzi), 250);
      return () => clearTimeout(t);
    }
  }, [queue, index]);

  if (queue.length === 0) {
    return <Loading />;
  }

  if (finished) {
    return <Done correct={correct} total={queue.filter((q) => q.kind !== "intro").length} />;
  }

  const item = queue[index];
  const progress = ((index) / queue.length) * 100;

  function advance(wasCorrect: boolean) {
    recordOutcome(item, wasCorrect);
    if (wasCorrect) setCorrect((c) => c + 1);
    setPicked(null);
    if (index + 1 >= queue.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function pick(opt: string) {
    if (picked !== null || !item.options) return;
    setPicked(opt);
    const wasCorrect = opt === item.answer;
    // Auto-advance after a short feedback flash
    setTimeout(() => advance(wasCorrect), wasCorrect ? 700 : 1500);
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-5">
        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-breeze rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {index + 1} / {queue.length}
        </span>
      </div>

      {item.kind === "intro" ? (
        <IntroCard item={item} onContinue={() => advance(true)} />
      ) : (
        <QuizCard item={item} picked={picked} onPick={pick} />
      )}
    </div>
  );
}

// ----- Intro card: just show the new word

function IntroCard({
  item,
  onContinue,
}: {
  item: SessionItem;
  onContinue: () => void;
}) {
  return (
    <>
      <Card className="overflow-hidden">
        <div className="px-8 py-12 sm:px-12 sm:py-14 text-center fade-up relative">
          <Badge variant="apricot" className="absolute top-5 left-5">
            New word
          </Badge>
          <button
            onClick={() => speak(item.word.hanzi)}
            className="absolute top-5 right-5 grid place-items-center w-9 h-9 rounded-full bg-muted hover:bg-cinnabar hover:text-white transition-colors"
            aria-label="Replay"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          <div
            className="font-hanzi leading-none mb-7 mt-4 text-foreground"
            style={{
              fontSize:
                item.word.hanzi.length > 2
                  ? "clamp(56px, 9vw, 88px)"
                  : "clamp(72px, 12vw, 120px)",
              fontWeight: 500,
            }}
          >
            {item.word.hanzi}
          </div>
          <div className="mb-2">
            <TonedPinyin pinyin={item.word.pinyin} />
          </div>
          <div className="text-foreground/80 text-base">
            {item.word.english}
          </div>
          {item.word.example && (
            <div className="mt-7 mx-auto max-w-md text-left border-t border-border pt-5">
              <div className="font-hanzi text-lg mb-1">
                {item.word.example.hanzi}
              </div>
              <div className="text-sm text-muted-foreground">
                {item.word.example.english}
              </div>
            </div>
          )}
        </div>
      </Card>

      <div className="mt-5 flex justify-end">
        <Button variant="cinnabar" size="lg" onClick={onContinue}>
          Got it →
        </Button>
      </div>
    </>
  );
}

// ----- Quiz card: 4 choices, auto-grade, auto-advance

function QuizCard({
  item,
  picked,
  onPick,
}: {
  item: SessionItem;
  picked: string | null;
  onPick: (opt: string) => void;
}) {
  const isAnswered = picked !== null;
  const isCorrect = picked === item.answer;

  return (
    <Card
      className={cn(
        "overflow-hidden transition-colors",
        isAnswered && isCorrect && "ring-2 ring-jade",
        isAnswered && !isCorrect && "ring-2 ring-cinnabar",
      )}
    >
      <div className="px-6 py-7 sm:px-8 sm:py-9">
        <div className="flex items-center justify-between mb-5">
          <Badge variant={item.isReview ? "cinnabar" : "secondary"}>
            {item.isReview ? "Review" : "Practice"}
          </Badge>
          <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {KIND_LABEL[item.kind]}
          </span>
        </div>

        <div className="text-center mb-6">
          {item.kind === "listen-pick" ? (
            <button
              onClick={() => speak(item.word.hanzi)}
              className="glass-pill-filled grid place-items-center w-20 h-20 rounded-full text-white mx-auto"
              aria-label="Replay"
            >
              <Volume2 className="w-7 h-7" />
            </button>
          ) : (
            <div
              className="font-hanzi leading-none my-4 text-foreground"
              style={{
                fontSize:
                  item.word.hanzi.length > 2
                    ? "clamp(56px, 9vw, 88px)"
                    : "clamp(72px, 12vw, 120px)",
                fontWeight: 500,
              }}
            >
              {item.word.hanzi}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(item.options ?? []).map((opt) => {
            const chosen = picked === opt;
            const isAnswer = opt === item.answer;
            let style = "border-border bg-surface hover:bg-muted";
            if (isAnswered) {
              if (isAnswer)
                style = "border-jade bg-jade-soft text-jade-deep";
              else if (chosen)
                style =
                  "border-cinnabar bg-cinnabar-soft text-cinnabar-deep line-through opacity-80";
              else style = "border-border bg-surface opacity-50";
            }
            return (
              <button
                key={opt}
                onClick={() => onPick(opt)}
                disabled={isAnswered}
                className={cn(
                  "rounded-xl border-2 p-3 text-left transition-all disabled:cursor-default",
                  style,
                )}
              >
                {item.kind === "listen-pick" ? (
                  <span className="font-hanzi text-2xl font-medium">
                    {opt}
                  </span>
                ) : item.kind === "pick-pinyin" ? (
                  <span className="text-base">
                    <TonedPinyin pinyin={opt} />
                  </span>
                ) : (
                  <span className="text-sm sm:text-base">{opt}</span>
                )}
              </button>
            );
          })}
        </div>

        {isAnswered && !isCorrect && (
          <div className="mt-4 text-sm text-muted-foreground fade-in">
            Answer:{" "}
            <span className="font-medium text-foreground">{item.answer}</span>
          </div>
        )}
      </div>
    </Card>
  );
}

// ----- Loading state

function Loading() {
  return (
    <Card className="p-12 text-center">
      <div className="text-sm text-muted-foreground">Loading…</div>
    </Card>
  );
}

// ----- Done

function Done({ correct, total }: { correct: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((correct / total) * 100);
  return (
    <Card className="p-10 text-center fade-up relative overflow-hidden">
      <InkSplash />
      <div
        className="font-hanzi text-6xl mb-4 text-cinnabar spring"
        style={{ fontWeight: 600 }}
      >
        完
      </div>
      <h2 className="text-2xl font-extrabold tracking-tight mb-1">
        Done for today.
      </h2>
      <p className="text-sm text-muted-foreground mb-2">
        {correct} of {total} right · {pct}%
      </p>
      <p className="text-sm text-muted-foreground mb-7">See you tomorrow.</p>
      <div className="flex gap-2 justify-center flex-wrap">
        <Link
          href="/practice"
          className="inline-flex items-center justify-center h-10 px-5 rounded-full border border-border text-sm font-semibold hover:bg-muted transition-colors"
        >
          Back to practice
        </Link>
        <Link
          href="/words"
          className="glass-pill-filled inline-flex items-center justify-center h-10 px-5 rounded-full text-white text-sm font-bold"
        >
          See your words →
        </Link>
      </div>
    </Card>
  );
}
