"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getTodaysNews, type NewsItem } from "@/lib/news";
import { readPlacement } from "@/lib/placement";

export default function NewsTeaser() {
  const [mounted, setMounted] = useState(false);
  const [item, setItem] = useState<NewsItem | null>(null);

  useEffect(() => {
    setMounted(true);
    const level = readPlacement().unlocked;
    setItem(getTodaysNews(level));
  }, []);

  if (!mounted || !item) {
    return <div className="h-[148px] rounded-3xl bg-surface border border-border" />;
  }

  const preview = item.body.slice(0, 48) + "…";
  const readSeconds = Math.max(20, Math.round(item.body.length / 4));
  const readLabel = readSeconds > 60 ? `${Math.round(readSeconds / 60)} min` : `${readSeconds}s`;

  return (
    <Link
      href="/news"
      className="group relative block rounded-3xl overflow-hidden border border-border transition-all duration-150 active:translate-y-1"
      style={{
        background:
          "linear-gradient(150deg, var(--cinnabar-soft) 0%, var(--surface) 60%)",
        boxShadow: "0 7px 15px -5px var(--cinnabar-deep), 0 10px 22px -10px rgba(199,76,60,0.32), inset 0 1px 0 rgba(255,255,255,0.6)",
      }}
    >
      {/* Decorative ink-wash blob */}
      <span
        aria-hidden
        className="absolute -right-8 -top-8 w-40 h-40 rounded-full opacity-20 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, var(--cinnabar) 0%, transparent 70%)",
        }}
      />

      <div className="relative p-5 sm:p-6">
        <div className="flex items-start gap-4 mb-4">
          <div
            className="grid place-items-center w-14 h-14 rounded-2xl bg-cinnabar text-white font-hanzi text-3xl shrink-0 group-hover:rotate-[-4deg] transition-transform"
            style={{
              fontWeight: 700,
              boxShadow: "0 6px 12px -4px var(--cinnabar-deep), inset 0 1px 0 rgba(255,255,255,0.25)",
            }}
            aria-hidden
          >
            闻
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[10px] uppercase tracking-[0.22em] text-cinnabar-deep font-bold">
                Today's news
              </span>
              <span className="text-[10px] text-muted-foreground font-semibold">
                · HSK {item.hsk} · {readLabel}
              </span>
            </div>
            <h3
              className="font-hanzi text-xl sm:text-2xl tracking-tight leading-tight mb-1"
              style={{ fontWeight: 600 }}
            >
              {item.title}
            </h3>
            <p className="text-xs text-foreground/60 italic">{item.titleEn}</p>
          </div>
        </div>

        <p
          className="font-hanzi text-[15px] sm:text-base leading-relaxed text-foreground/80 mb-4"
          style={{ fontWeight: 400 }}
        >
          {preview}
        </p>

        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-background/80 border border-border px-3 py-1 text-[10px] uppercase tracking-[0.18em] font-bold text-muted-foreground">
            #{item.tag}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-cinnabar-deep group-hover:translate-x-1 transition-transform">
            Read →
          </span>
        </div>
      </div>
    </Link>
  );
}
