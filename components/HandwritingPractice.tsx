"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

type HanziWriterModule = {
  default: {
    create: (
      target: HTMLElement,
      character: string,
      options: Record<string, unknown>,
    ) => HanziWriterInstance;
  };
};

type HanziWriterInstance = {
  quiz: (opts?: Record<string, unknown>) => void;
  cancelQuiz?: () => void;
  hideCharacter: () => void;
  showCharacter: () => void;
  setCharacter?: (c: string) => void;
};

export function HandwritingPractice({
  hanzi,
  size: maxSize = 200,
}: {
  hanzi: string;
  size?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const writersRef = useRef<HanziWriterInstance[]>([]);
  const [stats, setStats] = useState<
    { idx: number; mistakes: number; complete: boolean }[]
  >([]);
  const [ready, setReady] = useState(false);

  const chars = Array.from(hanzi);

  useEffect(() => {
    let cancelled = false;
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";
    writersRef.current = [];
    setStats(chars.map((_, i) => ({ idx: i, mistakes: 0, complete: false })));

    const containerWidth =
      containerRef.current.parentElement?.clientWidth ?? 320;
    const gap = 8;
    const perChar = Math.floor(
      (containerWidth - gap * (chars.length - 1)) / chars.length,
    );
    const size = Math.max(110, Math.min(maxSize, perChar));

    (async () => {
      try {
        const mod = (await import(
          "hanzi-writer"
        )) as unknown as HanziWriterModule;
        if (cancelled || !containerRef.current) return;

        for (let i = 0; i < chars.length; i++) {
          const ch = chars[i];
          const slot = document.createElement("div");
          slot.style.width = `${size}px`;
          slot.style.height = `${size}px`;
          slot.style.display = "inline-block";
          containerRef.current.appendChild(slot);

          try {
            const writer = mod.default.create(slot, ch, {
              width: size,
              height: size,
              padding: 8,
              strokeColor: "#0a0a0a",
              radicalColor: "#b32d27",
              outlineColor: "#e5e5e5",
              drawingColor: "#0a0a0a",
              showCharacter: false,
              showOutline: true,
              highlightOnComplete: true,
              leniency: 1.1,
              // Brush feel — default 4px stroke felt like a ballpoint
              // pen. Bumped to 32px for proper calligraphy weight.
              drawingWidth: 32,
              strokeWidth: 14,
            });
            writersRef.current.push(writer);

            writer.quiz({
              onMistake: () => {
                setStats((s) =>
                  s.map((st) =>
                    st.idx === i ? { ...st, mistakes: st.mistakes + 1 } : st,
                  ),
                );
              },
              onComplete: () => {
                setStats((s) =>
                  s.map((st) =>
                    st.idx === i ? { ...st, complete: true } : st,
                  ),
                );
              },
              showHintAfterMisses: 3,
            });
          } catch {
            slot.innerHTML = `<div style="display:grid;place-items:center;width:100%;height:100%;font-family:'Noto Serif SC',serif;font-size:${size * 0.7}px;color:#0a0a0a">${ch}</div>`;
          }
        }
        setReady(true);
      } catch {
        // ignore
      }
    })();

    return () => {
      cancelled = true;
      writersRef.current.forEach((w) => w.cancelQuiz?.());
    };
  }, [hanzi, maxSize, chars]);

  const reset = () => {
    setStats(chars.map((_, i) => ({ idx: i, mistakes: 0, complete: false })));
    writersRef.current.forEach((w) => {
      try {
        w.cancelQuiz?.();
        w.hideCharacter();
        w.quiz({
          onMistake: () => {
            // Note: onMistake here doesn't track per-char index in reset
          },
          showHintAfterMisses: 3,
        });
      } catch {}
    });
  };

  const totalMistakes = stats.reduce((s, st) => s + st.mistakes, 0);
  const allComplete = stats.length > 0 && stats.every((s) => s.complete);
  const accuracyHint =
    totalMistakes === 0
      ? "Perfect"
      : totalMistakes <= 2
        ? "Almost there"
        : totalMistakes <= 5
          ? "Keep going"
          : "Take it slow";

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex items-center gap-3 text-xs">
        <Badge variant="secondary">
          Mistakes <span className="ml-1 tabular-nums">{totalMistakes}</span>
        </Badge>
        <Badge variant={allComplete ? "cinnabar" : "outline"}>
          {allComplete ? "✓ Complete" : accuracyHint}
        </Badge>
      </div>

      <div
        ref={containerRef}
        className="flex gap-2 justify-center min-h-[120px] cursor-crosshair"
      />

      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={reset} disabled={!ready}>
          Try again
        </Button>
      </div>

      <p className="text-xs text-muted-foreground text-center max-w-xs leading-relaxed">
        Trace each stroke in the correct order. After 3 misses on a stroke, a
        hint will fade in.
      </p>
    </div>
  );
}
