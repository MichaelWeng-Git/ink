"use client";

import { useState } from "react";
import type { Story } from "@/lib/stories";
import type { Token } from "@/lib/readers";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { speak } from "@/lib/speak";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { rateWord } from "@/lib/progress";
import { Volume2 } from "lucide-react";
import StoryIllustration from "@/components/StoryIllustration";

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

function paragraphText(p: { tokens: Token[] }): string {
  return p.tokens.map((t) => (t.kind === "word" ? t.hanzi : t.text)).join("");
}

export default function StoryViewer({ story }: { story: Story }) {
  const [showTranslations, setShowTranslations] = useState(false);
  const [active, setActive] = useState<{
    token: Extract<Token, { kind: "word" }>;
    pi: number;
    ti: number;
  } | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());

  const addReview = (hanzi: string) => {
    rateWord(hanzi, "again");
    setAdded((s) => new Set([...s, hanzi]));
  };

  return (
    <div>
      <div className="flex items-center justify-center mb-8">
        <StoryIllustration
          kind={story.illustration}
          size={140}
          className="text-cinnabar"
        />
      </div>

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
            story.paragraphs.forEach((para, i) => {
              setTimeout(() => speak(paragraphText(para)), i * 3000);
            });
          }}
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden />
          Read aloud
        </Button>
      </div>

      <article className="rounded-2xl border border-border bg-surface p-7 sm:p-10">
        <div className="font-hanzi leading-[2.2] text-2xl sm:text-[26px]">
          {story.paragraphs.map((para, pi) => (
            <p key={pi} className="mb-6 last:mb-0">
              <span>
                {para.tokens.map((token, ti) => {
                  if (token.kind === "punct") {
                    return <span key={ti}>{token.text}</span>;
                  }
                  const isActive = active?.pi === pi && active?.ti === ti;
                  return (
                    <span
                      key={ti}
                      onClick={() =>
                        setActive(isActive ? null : { token, pi, ti })
                      }
                      onMouseEnter={() => !active && speak(token.hanzi)}
                      className={`cursor-pointer rounded transition-colors ${
                        isActive
                          ? "bg-cinnabar-soft text-cinnabar"
                          : "hover:bg-muted"
                      }`}
                    >
                      {token.hanzi}
                    </span>
                  );
                })}
              </span>
              {showTranslations && (
                <span className="block font-sans text-sm text-muted-foreground mt-2 leading-snug">
                  {para.translation}
                </span>
              )}
            </p>
          ))}
        </div>
      </article>

      <div className="mt-6 min-h-[80px]">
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
                  <Volume2 className="w-3.5 h-3.5" aria-hidden />
                  Listen
                </Button>
                {added.has(active.token.hanzi) ? (
                  <Badge variant="cinnabar">Added</Badge>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addReview(active.token.hanzi)}
                  >
                    + Review later
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ) : (
          <div className="text-sm text-muted-foreground text-center py-5">
            Tap any character to look it up.
          </div>
        )}
      </div>

      {/* Moral */}
      <div className="mt-10 rounded-2xl bg-apricot-soft/40 border border-border p-5 text-center">
        <div className="text-[11px] uppercase tracking-[0.22em] text-apricot-deep mb-2">
          The moral
        </div>
        <div className="font-bold text-base italic">{story.moral}</div>
      </div>
    </div>
  );
}
