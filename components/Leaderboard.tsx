"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import {
  getSupabase,
  isSupabaseConfigured,
  type Submission,
} from "@/lib/supabase";

type Tab = "week" | "all" | "votes";

export default function Leaderboard() {
  const [tab, setTab] = useState<Tab>("week");
  const [items, setItems] = useState<Submission[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabase();
    if (!supabase) return;

    setItems(null);
    let q = supabase
      .from("submissions")
      .select("*")
      .eq("flagged", false)
      .not("score", "is", null);

    if (tab === "week") {
      const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
      q = q
        .gte("created_at", since)
        .order("score", { ascending: false })
        .order("upvotes", { ascending: false });
    } else if (tab === "all") {
      q = q
        .order("score", { ascending: false })
        .order("upvotes", { ascending: false });
    } else {
      q = q
        .order("upvotes", { ascending: false })
        .order("score", { ascending: false });
    }

    q.limit(30).then(({ data, error: err }) => {
      if (err) {
        setError(err.message);
        setItems([]);
      } else {
        setItems((data as Submission[]) ?? []);
      }
    });
  }, [tab]);

  if (!isSupabaseConfigured()) {
    return (
      <Card className="p-8 text-center">
        <div className="font-hanzi text-3xl mb-3">设</div>
        <p className="text-sm text-muted-foreground">
          Connect Supabase to see the leaderboard.
        </p>
      </Card>
    );
  }

  return (
    <div>
      <div className="inline-flex items-center gap-1 rounded-xl bg-muted p-1 mb-6">
        {(
          [
            { id: "week", label: "This week" },
            { id: "all", label: "All time" },
            { id: "votes", label: "Most upvoted" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "px-3 h-7 rounded-lg text-[13px] font-medium transition-colors",
              tab === t.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl bg-cinnabar-soft text-cinnabar text-sm px-4 py-3 mb-4">
          {error}
        </div>
      )}

      {items === null ? (
        <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <li
              key={i}
              className="rounded-xl border border-border bg-surface overflow-hidden"
            >
              <div className="aspect-square bg-muted/60 animate-pulse" />
              <div className="p-4 space-y-2">
                <div className="h-5 w-1/2 rounded bg-muted/80 animate-pulse" />
                <div className="h-3 w-1/3 rounded bg-muted/60 animate-pulse" />
              </div>
            </li>
          ))}
        </ol>
      ) : items.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="font-hanzi text-5xl mb-3 text-cinnabar">墨</div>
          <h3 className="text-lg font-bold mb-1.5">A blank page.</h3>
          <p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto leading-relaxed">
            No one has written here yet. The leaderboard is waiting for the
            first stroke — make it yours.
          </p>
          <Link
            href="/write"
            className="glass-pill-filled inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full text-white text-sm font-bold"
          >
            Submit handwriting →
          </Link>
        </Card>
      ) : (
        <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
          {items.map((s, i) => (
            <li
              key={s.id}
              style={{ ["--i" as never]: i } as React.CSSProperties}
              className="fade-up"
            >
              <Link
                href={`/write/${s.id}`}
                className="card group block rounded-xl border border-border bg-background overflow-hidden shadow-sm hover:shadow-md hover:border-foreground/20 transition-all"
              >
                <div className="aspect-square bg-muted relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.image_url}
                    alt={s.hanzi}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute top-2 left-2">
                    <Badge variant="default" className="font-mono">
                      #{i + 1}
                    </Badge>
                  </div>
                  <div className="absolute top-2 right-2">
                    <Badge variant="cinnabar">{s.score}</Badge>
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="font-hanzi text-2xl mb-0.5">{s.hanzi}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {s.display_name}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    ▲ {s.upvotes}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
