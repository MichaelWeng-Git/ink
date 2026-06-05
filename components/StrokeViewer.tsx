"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getMultiEtymology } from "@/lib/etymology";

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
  animateCharacter: () => void;
  loopCharacterAnimation: () => void;
  cancelQuiz?: () => void;
  hideCharacter: () => void;
  showCharacter: () => void;
  quiz: (opts?: Record<string, unknown>) => void;
};

export function StrokeViewer({
  hanzi,
  size: maxSize = 200,
}: {
  hanzi: string;
  size?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const writersRef = useRef<HanziWriterInstance[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const chars = Array.from(hanzi);
  const etyms = getMultiEtymology(hanzi);
  const hasEtym = etyms.some((e) => e.etym);

  useEffect(() => {
    let cancelled = false;
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";
    writersRef.current = [];

    // Responsive size: scale down so all chars fit in container width.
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

        for (const ch of chars) {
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
              showCharacter: true,
              showOutline: true,
              strokeAnimationSpeed: 1,
              delayBetweenStrokes: 120,
            });
            writersRef.current.push(writer);
          } catch {
            slot.innerHTML = `<div style="display:grid;place-items:center;width:100%;height:100%;font-family:'Noto Serif SC',serif;font-size:${size * 0.7}px;color:#0a0a0a">${ch}</div>`;
          }
        }
        setReady(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hanzi, maxSize, chars]);

  const animate = () => {
    writersRef.current.forEach((w, i) => {
      setTimeout(() => w.animateCharacter(), i * 800);
    });
  };

  if (error) {
    return (
      <div className="text-sm text-muted-foreground p-6 text-center">
        Stroke data unavailable.
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <div
        ref={containerRef}
        className="flex gap-2 justify-center min-h-[120px]"
      />
      <Button variant="cinnabar" size="md" onClick={animate} disabled={!ready}>
        Animate
      </Button>
      <p className="text-xs text-muted-foreground">
        The radical is shown in cinnabar. Order matters.
      </p>

      {hasEtym && (
        <div className="w-full mt-4 pt-6 border-t border-border">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-4 text-center">
            Components
          </div>
          <div className="space-y-4">
            {etyms.map(
              (e, i) =>
                e.etym && (
                  <div key={i} className="flex items-start gap-4">
                    <div className="font-hanzi text-3xl text-foreground leading-none w-10 text-center">
                      {e.char}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        {e.etym.components.map((c, j) => (
                          <span
                            key={j}
                            className="inline-flex items-center gap-1 rounded-xl bg-muted px-2 py-0.5 text-xs"
                          >
                            <span className="font-hanzi text-sm">{c.hanzi}</span>
                            <span className="text-muted-foreground">·</span>
                            <span className="text-muted-foreground">
                              {c.meaning}
                            </span>
                          </span>
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {e.etym.story}
                      </p>
                    </div>
                  </div>
                ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}
