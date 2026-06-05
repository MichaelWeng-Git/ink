"use client";

import { useState } from "react";
import type { Reader, Token } from "@/lib/readers";
import { rateWord } from "@/lib/progress";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { speak } from "@/lib/speak";
import { Volume2 } from "lucide-react";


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

export default function ReaderViewer({ reader }: { reader: Reader }) {
  const [active, setActive] = useState<{
    token: Extract<Token, { kind: "word" }>;
    sIdx: number;
    tIdx: number;
  } | null>(null);
  const [showTranslations, setShowTranslations] = useState(false);
  const [added, setAdded] = useState<Set<string>>(new Set());

  const handleAdd = (hanzi: string) => {
    rateWord(hanzi, "again"); // mark as needs-review
    setAdded((s) => new Set([...s, hanzi]));
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowTranslations((s) => !s)}
        >
          {showTranslations ? "Hide" : "Show"} translations
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={() => {
            const fullText = reader.sentences
              .map((s) =>
                s.tokens
                  .map((t) => (t.kind === "word" ? t.hanzi : t.text))
                  .join(""),
              )
              .join("");
            speak(fullText);
          }}
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden />
          Read aloud
        </Button>
      </div>

      <article className="rounded-xl border border-border bg-background p-7 sm:p-10 shadow-sm">
        <div className="font-hanzi leading-[2.1] text-2xl sm:text-[28px]">
          {reader.sentences.map((sentence, sIdx) => (
            <p key={sIdx} className="mb-6 last:mb-0">
              <span>
                {sentence.tokens.map((token, tIdx) => {
                  if (token.kind === "punct") {
                    return <span key={tIdx}>{token.text}</span>;
                  }
                  const isActive =
                    active?.sIdx === sIdx && active?.tIdx === tIdx;
                  return (
                    <span
                      key={tIdx}
                      onClick={() =>
                        setActive(
                          isActive ? null : { token, sIdx, tIdx },
                        )
                      }
                      onMouseEnter={() =>
                        !active && speak(token.hanzi)
                      }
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
                  {sentence.translation}
                </span>
              )}
            </p>
          ))}
        </div>
      </article>

      {/* Word panel */}
      <div className="mt-5 min-h-[80px]">
        {active ? (
          <div className="rounded-xl border border-border bg-background p-5 shadow-sm fade-up">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <div className="font-hanzi text-3xl mb-1">
                  {active.token.hanzi}
                </div>
                <TonedPinyin pinyin={active.token.pinyin} />
                <div className="text-sm text-muted-foreground mt-1">
                  {active.token.english}
                </div>
              </div>
              <div className="flex flex-col gap-2 items-end">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => speak(active.token.hanzi)}
                >
                  Listen
                </Button>
                {added.has(active.token.hanzi) ? (
                  <Badge variant="cinnabar">Added to review</Badge>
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
          </div>
        ) : (
          <div className="text-sm text-muted-foreground text-center py-5">
            Click any character to look it up.
          </div>
        )}
      </div>
    </div>
  );
}
