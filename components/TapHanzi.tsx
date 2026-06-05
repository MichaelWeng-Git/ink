"use client";

import { useState } from "react";
import HanziPopover from "@/components/HanziPopover";
import { isHanzi } from "@/lib/dictionary";

/**
 * Makes every hanzi character in `text` individually tappable. On tap, a
 * floating <HanziPopover> shows pinyin / meaning / Listen / "Save".
 *
 * Non-hanzi characters (punctuation, latin, digits, pinyin) pass through
 * untouched — no wrapping, no event handlers, no visual change.
 *
 * Use anywhere Chinese text appears that you want learners to be able to
 * inspect — Mò Mò replies, example sentences, scenario dialogue, etc.
 */
export default function TapHanzi({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const [active, setActive] = useState<{ char: string; rect: DOMRect } | null>(null);

  const onTap = (ch: string, e: React.MouseEvent<HTMLSpanElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setActive({ char: ch, rect });
  };

  // Split text into a flat list of chars. Wrap each hanzi in a tappable
  // <span>; everything else as a plain string node.
  const nodes: React.ReactNode[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (isHanzi(ch)) {
      nodes.push(
        <span
          key={i}
          role="button"
          tabIndex={0}
          onClick={(e) => onTap(ch, e)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              const rect = (e.currentTarget as HTMLSpanElement).getBoundingClientRect();
              setActive({ char: ch, rect });
            }
          }}
          className="cursor-pointer rounded-sm transition-colors hover:bg-cinnabar-soft/60 focus:outline-none focus-visible:bg-cinnabar-soft/60"
        >
          {ch}
        </span>,
      );
    } else {
      nodes.push(ch);
    }
  }

  return (
    <>
      <span className={className}>{nodes}</span>
      {active && (
        <HanziPopover
          hanzi={active.char}
          anchor={active.rect}
          onClose={() => setActive(null)}
        />
      )}
    </>
  );
}
