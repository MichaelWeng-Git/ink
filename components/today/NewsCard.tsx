"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Tiny news strip — ONE rotating headline (every 6s) on a single
 * line. Sits unobtrusively above the lesson path. User feedback:
 * "今日新闻的这个位置太占地方了，要不你改成一个很小的组件".
 *
 * Pulls from /api/news (Claude-generated, cached 1h on the server).
 * Renders nothing while the API hasn't responded yet.
 */
type Item = { id: string; hanzi: string; en: string };

export default function NewsCard() {
  const [items, setItems] = useState<Item[]>([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/news");
        if (!res.ok) return;
        const data = (await res.json()) as { items?: Item[] };
        if (cancelled) return;
        if (Array.isArray(data.items)) setItems(data.items.slice(0, 3));
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Rotate every 6s when there's more than one item.
  useEffect(() => {
    if (items.length < 2) return;
    const t = window.setInterval(() => {
      setIdx((i) => (i + 1) % items.length);
    }, 6000);
    return () => window.clearInterval(t);
  }, [items.length]);

  if (items.length === 0) return null;
  const it = items[idx];

  return (
    <Link
      href="/news"
      className="press flex items-center gap-2.5 mb-4 px-3 py-2 rounded-2xl bg-surface"
      style={{ border: "1px solid var(--border)" }}
    >
      {/* "新闻" label chip */}
      <span
        className="shrink-0 text-[9px] uppercase tracking-[0.22em] font-extrabold px-2 py-1 rounded-full"
        style={{
          background: "var(--cinnabar-soft)",
          color: "var(--cinnabar-deep)",
        }}
      >
        News
      </span>
      {/* Single-line rotating headline. Hanzi takes the prime space;
          English shrinks down. Both truncate so we never wrap. */}
      <span
        key={it.id}
        className="flex-1 min-w-0 font-hanzi text-sm leading-tight truncate"
        style={{ fontWeight: 500, animation: "news-fade 350ms ease-out" }}
      >
        {it.hanzi}
      </span>
      <span className="text-muted-foreground/70 text-xs shrink-0">→</span>
      <style jsx>{`
        @keyframes news-fade {
          0% { opacity: 0; transform: translateY(-2px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </Link>
  );
}
