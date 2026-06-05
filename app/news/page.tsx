"use client";

import { useEffect, useState } from "react";
import BackButton from "@/components/ui/BackButton";
import {
  formatNewsDate,
  getTodaysNews,
  type NewsItem,
} from "@/lib/news";
import { readPlacement } from "@/lib/placement";

export default function NewsPage() {
  const [mounted, setMounted] = useState(false);
  const [item, setItem] = useState<NewsItem | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);

  useEffect(() => {
    setMounted(true);
    const level = readPlacement().unlocked;
    setItem(getTodaysNews(level));
  }, []);

  if (!mounted) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12">
        <div className="h-[60vh] rounded-2xl border border-border bg-surface" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12">
        <div className="mb-4">
          <BackButton fallbackHref="/today" label="Back" variant="pill" />
        </div>
        <p className="text-muted-foreground">
          No news today. Check back tomorrow.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10 sm:py-14">
      <div className="mb-4">
        <BackButton fallbackHref="/today" label="Back" variant="pill" />
      </div>

      <header className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-[11px] uppercase tracking-[0.22em] text-cinnabar-deep font-bold">
            Daily news · 今日新闻
          </span>
          <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
            · HSK {item.hsk}
          </span>
          <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
            · {item.tag}
          </span>
        </div>
        <div className="text-xs text-muted-foreground mb-3 font-semibold tracking-wide">
          {formatNewsDate()}
        </div>
        <h1
          className="font-hanzi text-3xl sm:text-[40px] leading-tight mb-2"
          style={{ fontWeight: 600 }}
        >
          {item.title}
        </h1>
        <p className="text-muted-foreground italic text-sm sm:text-base">
          {item.titleEn}
        </p>
      </header>

      <article
        className="font-hanzi text-lg sm:text-xl leading-relaxed text-foreground mb-8"
        style={{ fontWeight: 400 }}
      >
        {item.body}
      </article>

      <button
        type="button"
        onClick={() => setShowTranslation((s) => !s)}
        className="inline-flex items-center justify-center h-10 px-5 rounded-full bg-foreground text-background text-xs font-bold hover:brightness-110 transition-all"
      >
        {showTranslation ? "Hide translation" : "Show translation"}
      </button>

      {showTranslation && (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-5 sm:p-6 fade-up">
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
            English
          </div>
          <p className="text-foreground/85 leading-relaxed">{item.bodyEn}</p>
        </div>
      )}

      <p className="text-[11px] text-muted-foreground italic mt-10">
        A short piece written for your level. New article tomorrow.
      </p>
    </div>
  );
}
