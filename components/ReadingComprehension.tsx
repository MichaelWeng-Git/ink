"use client";

import { useState } from "react";
import type { Question } from "@/lib/readers";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import InkSplash from "@/components/InkSplash";
import { cn } from "@/lib/utils";

export default function ReadingComprehension({
  questions,
}: {
  questions: Question[];
}) {
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  if (questions.length === 0) return null;
  const q = questions[index];

  function start() {
    setRunning(true);
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  }

  function pick(opt: string) {
    if (picked !== null) return;
    setPicked(opt);
    if (opt === q.answer) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  }

  if (!running) {
    return (
      <Card className="p-6 text-center">
        <div
          className="font-hanzi text-3xl mb-2 text-cinnabar"
          style={{ fontWeight: 600 }}
        >
          问
        </div>
        <h3 className="text-base font-bold mb-1">Did you get it?</h3>
        <p className="text-sm text-muted-foreground mb-4">
          {questions.length} quick questions about what you just read.
        </p>
        <Button variant="cinnabar" size="md" onClick={start}>
          Start
        </Button>
      </Card>
    );
  }

  if (done) {
    const passed = score >= Math.ceil(questions.length * 0.66);
    return (
      <Card className="p-8 text-center fade-up relative overflow-hidden">
        {passed && <InkSplash />}
        <div
          className={`font-hanzi text-5xl mb-3 ${passed ? "text-jade-deep spring" : "text-muted-foreground"}`}
          style={{ fontWeight: 600 }}
        >
          {passed ? "懂" : "再"}
        </div>
        <h3 className="text-2xl font-extrabold tracking-tight mb-1">
          {score} / {questions.length} right
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          {passed ? "You got it." : "Re-read and try again."}
        </p>
        <Button variant="outline" size="md" onClick={start}>
          Retry
        </Button>
      </Card>
    );
  }

  const isAnswered = picked !== null;
  const isCorrect = picked === q.answer;

  return (
    <Card className="p-6 fade-up">
      <div className="flex items-center justify-between mb-4">
        <Badge variant="outline">
          Question {index + 1} / {questions.length}
        </Badge>
        <Badge variant="secondary">
          Score <span className="ml-1 tabular-nums">{score}</span>
        </Badge>
      </div>

      <div className="text-base font-bold mb-4">{q.prompt}</div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {q.options.map((opt) => {
          const chosen = picked === opt;
          const isAnswer = opt === q.answer;
          let style = "border-border bg-surface hover:bg-muted";
          if (isAnswered) {
            if (isAnswer)
              style = "border-jade bg-jade-soft text-jade-deep";
            else if (chosen)
              style = "border-cinnabar/50 bg-cinnabar-soft/50 line-through opacity-70";
            else style = "border-border bg-surface opacity-50";
          }
          return (
            <button
              key={opt}
              onClick={() => pick(opt)}
              disabled={isAnswered}
              className={cn(
                "rounded-xl border p-3 text-left text-sm transition-colors disabled:cursor-default",
                style,
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="mt-5 flex items-center justify-between fade-in">
          <div className="text-sm">
            {isCorrect ? (
              <span className="text-jade-deep font-medium">Correct.</span>
            ) : (
              <span className="text-muted-foreground">
                Answer:{" "}
                <span className="font-medium text-foreground">{q.answer}</span>
              </span>
            )}
          </div>
          <Button variant="cinnabar" size="sm" onClick={next}>
            {index + 1 >= questions.length ? "Finish" : "Next →"}
          </Button>
        </div>
      )}
    </Card>
  );
}
