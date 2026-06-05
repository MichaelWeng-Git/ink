"use client";

import { useEffect, useState, useRef } from "react";
import { cn } from "@/lib/utils";

const FONTS = [
  {
    id: "serif",
    label: "宋",
    name: "Serif (Song)",
    cssVar: "var(--font-hanzi-serif)",
  },
  {
    id: "sans",
    label: "黑",
    name: "Sans (Hei)",
    cssVar: "var(--font-hanzi-sans)",
  },
  {
    id: "script",
    label: "楷",
    name: "Brush (Kai)",
    cssVar: "var(--font-hanzi-script)",
  },
] as const;

const KEY = "mandarin.hanzi-font";

export default function HanziFontSwitcher() {
  const [active, setActive] = useState<string>("serif");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Apply on mount + when changed
  useEffect(() => {
    const saved =
      typeof window !== "undefined"
        ? window.localStorage.getItem(KEY)
        : null;
    if (saved && FONTS.find((f) => f.id === saved)) {
      setActive(saved);
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const font = FONTS.find((f) => f.id === active);
    if (font) {
      document.documentElement.style.setProperty(
        "--font-hanzi-active",
        font.cssVar,
      );
    }
    try {
      window.localStorage.setItem(KEY, active);
    } catch {}
  }, [active]);

  // Close on outside click
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const current = FONTS.find((f) => f.id === active) ?? FONTS[0];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="grid place-items-center w-8 h-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        aria-label="Switch hanzi font"
        title={`Hanzi font: ${current.name}`}
      >
        <span
          className="text-base font-medium"
          style={{
            fontFamily: `${current.cssVar}, "Noto Serif SC", serif`,
          }}
        >
          {current.label}
        </span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-44 rounded-lg border border-border bg-background shadow-md p-1 fade-in z-50"
        >
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground px-2 py-1">
            Hanzi font
          </div>
          {FONTS.map((f) => (
            <button
              key={f.id}
              onClick={() => {
                setActive(f.id);
                setOpen(false);
              }}
              role="menuitem"
              className={cn(
                "w-full flex items-center justify-between gap-3 px-2 py-1.5 rounded-xl hover:bg-muted transition-colors text-sm",
                active === f.id && "bg-muted",
              )}
            >
              <span className="flex items-center gap-3">
                <span
                  className="text-xl"
                  style={{
                    fontFamily: `${f.cssVar}, "Noto Serif SC", serif`,
                  }}
                >
                  汉字
                </span>
                <span className="text-foreground">{f.name}</span>
              </span>
              {active === f.id && (
                <span className="text-xs text-cinnabar">●</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
