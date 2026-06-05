"use client";

import { useState } from "react";
import type { Scenario, Turn } from "@/lib/scenarios";
import type { Token } from "@/lib/readers";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { rateWord } from "@/lib/progress";
import { speak } from "@/lib/speak";


function turnHanzi(turn: Turn): string {
  return turn.tokens
    .map((t) => (t.kind === "word" ? t.hanzi : t.text))
    .join("");
}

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

export default function ScenarioViewer({ scenario }: { scenario: Scenario }) {
  const [showTranslations, setShowTranslations] = useState(false);
  const [active, setActive] = useState<{
    token: Extract<Token, { kind: "word" }>;
    turnIdx: number;
    tokenIdx: number;
  } | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());

  const handleAdd = (hanzi: string) => {
    rateWord(hanzi, "again");
    setAdded((s) => new Set([...s, hanzi]));
  };

  return (
    <div>
      {/* Vocab focus chips */}
      {scenario.vocab_focus.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Watch for
          </span>
          {scenario.vocab_focus.map((v) => (
            <span
              key={v}
              className="font-hanzi px-2.5 py-1 rounded-xl bg-apricot-soft text-apricot-deep text-sm font-medium"
            >
              {v}
            </span>
          ))}
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowTranslations((s) => !s)}
        >
          {showTranslations ? "Hide" : "Show"} translations
        </Button>
        <Button
          variant="cinnabar"
          size="sm"
          onClick={() => {
            // Read each turn with a small pause
            scenario.turns.forEach((t, i) => {
              setTimeout(() => speak(turnHanzi(t)), i * 2400);
            });
          }}
        >
          Play all
        </Button>
      </div>

      <div className="space-y-3">
        {scenario.turns.map((turn, tIdx) => {
          const isYou = turn.speaker === "B";
          return (
            <div
              key={tIdx}
              className={`flex ${isYou ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-3xl px-5 py-4 border ${
                  isYou
                    ? "bg-cinnabar text-white border-cinnabar-deep"
                    : "bg-jade-soft text-foreground border-jade/30"
                }`}
              >
                <div
                  className={`text-[10px] uppercase tracking-[0.22em] mb-2 ${
                    isYou ? "text-white/70" : "text-jade-deep/80"
                  }`}
                >
                  {turn.who}
                </div>
                <div className="font-hanzi leading-snug text-lg sm:text-[22px] mb-1">
                  {turn.tokens.map((token, kIdx) => {
                    if (token.kind === "punct") {
                      return <span key={kIdx}>{token.text}</span>;
                    }
                    const isActive =
                      active?.turnIdx === tIdx && active?.tokenIdx === kIdx;
                    return (
                      <span
                        key={kIdx}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActive(
                            isActive
                              ? null
                              : { token, turnIdx: tIdx, tokenIdx: kIdx },
                          );
                        }}
                        onMouseEnter={() => !active && speak(token.hanzi)}
                        className={`cursor-pointer rounded transition-colors ${
                          isActive
                            ? isYou
                              ? "bg-white/20"
                              : "bg-jade-deep/15"
                            : isYou
                              ? "hover:bg-white/10"
                              : "hover:bg-jade-deep/10"
                        }`}
                      >
                        {token.hanzi}
                      </span>
                    );
                  })}
                </div>
                {showTranslations && (
                  <div
                    className={`text-sm font-sans ${
                      isYou ? "text-white/85" : "text-foreground/65"
                    }`}
                  >
                    {turn.translation}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lookup panel */}
      <div className="mt-5">
        {active ? (
          <Card className="p-5 fade-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-hanzi text-3xl mb-1.5">
                  {active.token.hanzi}
                </div>
                <div className="mb-1">
                  <TonedPinyin pinyin={active.token.pinyin} />
                </div>
                <div className="text-sm text-muted-foreground">
                  {active.token.english}
                </div>
              </div>
              <div className="flex flex-col gap-2 items-end">
                <Button
                  variant="cinnabar"
                  size="sm"
                  onClick={() => speak(active.token.hanzi)}
                >
                  Listen
                </Button>
                {added.has(active.token.hanzi) ? (
                  <Badge variant="cinnabar">Added</Badge>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAdd(active.token.hanzi)}
                  >
                    + Review later
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ) : (
          <div className="text-sm text-muted-foreground text-center py-4">
            Tap any character to look it up.
          </div>
        )}
      </div>
    </div>
  );
}
