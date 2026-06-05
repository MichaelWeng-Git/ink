"use client";

import { useEffect, useMemo, useState } from "react";
import type { Word } from "@/lib/curriculum";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { setQuizResult, getQuizResult } from "@/lib/progress";
import InkSplash from "@/components/InkSplash";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { cn } from "@/lib/utils";
import { speak } from "@/lib/speak";
import { Volume2 } from "lucide-react";

type QType = "h2p" | "h2e" | "e2h" | "audio2h";

type Question = {
  type: QType;
  prompt: string; // hanzi or english or audio (we play hanzi)
  promptHint?: string; // small caption above
  answer: string; // canonical answer
  options: string[]; // including answer
  word: Word;
};


function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pick<T>(arr: T[], n: number, exclude: T): T[] {
  const pool = arr.filter((x) => x !== exclude);
  return shuffle(pool).slice(0, n);
}

function buildQuestions(words: Word[]): Question[] {
  if (words.length < 4) return [];
  // Two question types only — keep the ones that test real recall:
  // h2e = "what does this character mean?", audio2h = "you heard this — pick it"
  const types: QType[] = ["h2e", "audio2h"];
  const used = new Set<string>();
  const qs: Question[] = [];

  for (const t of types) {
    // pick a word not yet used as prompt
    const candidates = words.filter((w) => !used.has(w.hanzi));
    const word = candidates[Math.floor(Math.random() * candidates.length)] ?? words[0];
    used.add(word.hanzi);

    let q: Question;
    switch (t) {
      case "h2p": {
        const distractors = pick(
          words.map((w) => w.pinyin),
          3,
          word.pinyin,
        );
        q = {
          type: t,
          prompt: word.hanzi,
          promptHint: "Pick the pinyin",
          answer: word.pinyin,
          options: shuffle([word.pinyin, ...distractors]),
          word,
        };
        break;
      }
      case "h2e": {
        const distractors = pick(
          words.map((w) => w.english),
          3,
          word.english,
        );
        q = {
          type: t,
          prompt: word.hanzi,
          promptHint: "Pick the meaning",
          answer: word.english,
          options: shuffle([word.english, ...distractors]),
          word,
        };
        break;
      }
      case "e2h": {
        const distractors = pick(
          words.map((w) => w.hanzi),
          3,
          word.hanzi,
        );
        q = {
          type: t,
          prompt: word.english,
          promptHint: "Pick the character",
          answer: word.hanzi,
          options: shuffle([word.hanzi, ...distractors]),
          word,
        };
        break;
      }
      case "audio2h": {
        const distractors = pick(
          words.map((w) => w.hanzi),
          3,
          word.hanzi,
        );
        q = {
          type: t,
          prompt: word.hanzi, // will play this via TTS
          promptHint: "Listen and pick",
          answer: word.hanzi,
          options: shuffle([word.hanzi, ...distractors]),
          word,
        };
        break;
      }
    }
    qs.push(q);
  }
  return qs;
}

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span>
      {parts.map((p, i) => (
        <span key={i} style={{ color: toneColor(p.tone) }}>
          {p.syllable}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

export default function LessonQuiz({
  words,
  storageKey,
}: {
  words: Word[];
  storageKey: string;
}) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  const previousResult = useMemo(
    () => (typeof window === "undefined" ? null : getQuizResult(storageKey)),
    [storageKey],
  );

  const start = () => {
    const qs = buildQuestions(words);
    if (qs.length === 0) return;
    setQuestions(qs);
    setIndex(0);
    setPicked(null);
    setScore(0);
    setRunning(true);
    setFinished(false);
  };

  const current = questions[index];

  // Auto-play audio for listen-type questions
  useEffect(() => {
    if (running && current && current.type === "audio2h" && picked === null) {
      const t = setTimeout(() => speak(current.prompt), 250);
      return () => clearTimeout(t);
    }
  }, [running, index, current, picked]);

  const choose = (option: string) => {
    if (picked !== null) return;
    setPicked(option);
    if (option === current.answer) setScore((s) => s + 1);
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      const final = score / questions.length;
      const passed = final >= 0.5;
      setQuizResult(storageKey, final, passed);
      setFinished(true);
      return;
    }
    setPicked(null);
    setIndex((i) => i + 1);
  };

  if (!running) {
    return (
      <Card className="p-6 text-center">
        <div className="font-hanzi text-3xl mb-3">测</div>
        <h3 className="text-base font-semibold mb-1">Lesson quiz</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Two quick questions. Pass both to complete the lesson.
        </p>
        {previousResult && (
          <div className="mb-4 flex justify-center gap-2">
            <Badge variant={previousResult.passed ? "cinnabar" : "secondary"}>
              Last attempt: {Math.round(previousResult.score * 100)}%
              {previousResult.passed ? " · ✓" : ""}
            </Badge>
          </div>
        )}
        <Button variant="cinnabar" size="lg" onClick={start}>
          Start quiz
        </Button>
      </Card>
    );
  }

  if (finished) {
    const final = score / questions.length;
    const passed = final >= 0.5;
    return (
      <Card className="p-8 text-center fade-up relative overflow-hidden">
        {passed && <InkSplash />}
        <div
          className={`font-hanzi text-6xl mb-4 ${passed ? "text-jade-deep spring" : "text-muted-foreground"}`}
          style={{ fontWeight: 600 }}
        >
          {passed ? "成" : "再"}
        </div>
        <h3 className="text-2xl font-extrabold tracking-tight mb-2">
          {passed ? "Passed." : "Almost — try again."}
        </h3>
        <p className="text-sm text-muted-foreground mb-1">
          You got {score} of {questions.length} right.
        </p>
        <p className="text-sm text-muted-foreground mb-6 tabular-nums">
          {Math.round(final * 100)}%
        </p>
        <div className="flex gap-2 justify-center">
          <Button variant="outline" size="md" onClick={start}>
            Retake
          </Button>
        </div>
      </Card>
    );
  }

  if (!current) return null;

  const isCorrect = picked === current.answer;

  return (
    <Card className="p-6 fade-up">
      <div className="flex items-center justify-between mb-5">
        <Badge variant="outline">
          Question {index + 1} / {questions.length}
        </Badge>
        <Badge variant="secondary">
          Score <span className="ml-1 tabular-nums">{score}</span>
        </Badge>
      </div>

      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-3 text-center">
        {current.promptHint}
      </div>

      <div className="text-center mb-7">
        {current.type === "audio2h" ? (
          <div className="flex flex-col items-center gap-3">
            <button
              onClick={() => speak(current.prompt)}
              className="grid place-items-center w-20 h-20 rounded-full bg-muted hover:bg-foreground hover:text-background transition-colors"
              aria-label="Replay audio"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden />
            </button>
            <p className="text-xs text-muted-foreground">Tap to replay</p>
          </div>
        ) : current.type === "e2h" ? (
          <div className="text-2xl font-medium">{current.prompt}</div>
        ) : (
          <div className="font-hanzi text-6xl sm:text-7xl leading-none">
            {current.prompt}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {current.options.map((opt) => {
          const chosen = picked === opt;
          const isAnswer = opt === current.answer;
          let style = "border-border bg-background hover:bg-muted";
          if (picked !== null) {
            if (isAnswer) style = "border-cinnabar bg-cinnabar-soft text-cinnabar";
            else if (chosen)
              style = "border-border bg-muted text-muted-foreground line-through";
            else style = "border-border bg-background opacity-60";
          }
          return (
            <button
              key={opt}
              onClick={() => choose(opt)}
              disabled={picked !== null}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors disabled:cursor-default",
                style,
              )}
            >
              {current.type === "h2p" ? (
                <span className="text-base">
                  <TonedPinyin pinyin={opt} />
                </span>
              ) : current.type === "h2e" ? (
                <span className="text-sm sm:text-base">{opt}</span>
              ) : (
                <span className="font-hanzi text-2xl">{opt}</span>
              )}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div className="mt-5 flex items-center justify-between fade-in">
          <div className="text-sm">
            {isCorrect ? (
              <span className="text-cinnabar font-medium">Correct.</span>
            ) : (
              <span className="text-muted-foreground">
                Answer:{" "}
                <span className="text-foreground font-medium">
                  {current.answer}
                </span>
              </span>
            )}
          </div>
          <Button variant="cinnabar" size="sm" onClick={next}>
            {index + 1 === questions.length ? "Finish" : "Next →"}
          </Button>
        </div>
      )}
    </Card>
  );
}
