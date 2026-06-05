"use client";

import { useEffect, useState } from "react";
import {
  REGIONS,
  readRegion,
  writeRegion,
  clearRegion,
  type Region,
  type RegionId,
} from "@/lib/regions";

export default function RegionPicker() {
  const [mounted, setMounted] = useState(false);
  const [selected, setSelected] = useState<RegionId | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setMounted(true);
    setSelected(readRegion());
  }, []);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-64" />;
  }

  const filtered = query
    ? REGIONS.filter((r) => {
        const q = query.toLowerCase();
        return (
          r.name.en.toLowerCase().includes(q) ||
          r.name.zh.includes(query) ||
          r.exam.toLowerCase().includes(q)
        );
      })
    : REGIONS;

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 sm:p-7">
      <div className="flex items-end justify-between gap-3 flex-wrap mb-1">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">
            Region
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            Where are you learning?
          </h2>
        </div>
        {selected && (
          <button
            type="button"
            onClick={() => {
              clearRegion();
              setSelected(null);
            }}
            className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground font-bold"
          >
            Clear
          </button>
        )}
      </div>
      <p className="text-sm text-muted-foreground mb-5 leading-relaxed max-w-xl">
        我们用你的地区参照{" "}
        <span className="text-foreground font-semibold">
          当地学校系统毕业生的中文水平
        </span>
        ，给你的中文力一条目标线。完全可选，可随时改。
      </p>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search · 美国 / Singapore / GCSE…"
        className="w-full h-11 px-4 mb-4 rounded-xl border-2 border-border bg-background focus-visible:outline-none focus-visible:border-foreground/40 text-sm"
      />

      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[440px] overflow-y-auto pr-1">
        {filtered.map((r) => {
          const active = r.id === selected;
          return (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => {
                  writeRegion(r.id);
                  setSelected(r.id);
                }}
                className={`w-full text-left rounded-2xl border-2 p-3.5 transition-all flex items-start gap-3 ${
                  active
                    ? "border-foreground bg-foreground/[0.04]"
                    : "border-border bg-background hover:border-foreground/30"
                }`}
                style={
                  active
                    ? { boxShadow: "0 5px 9px -3px var(--foreground)" }
                    : undefined
                }
              >
                <span className="text-2xl shrink-0 leading-none mt-0.5" aria-hidden>
                  {r.flag}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 mb-0.5 flex-wrap">
                    <div className="text-sm font-extrabold tracking-tight truncate">
                      {r.name.en}
                    </div>
                    {r.targetHSK !== null && (
                      <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-bold tabular-nums shrink-0">
                        HSK {r.targetHSK} · {r.targetScore}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground leading-snug">
                    {r.blurb}
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      {filtered.length === 0 && (
        <div className="text-sm text-muted-foreground italic py-8 text-center">
          No match. Try 自学 or pick &quot;Self-study&quot;.
        </div>
      )}
    </section>
  );
}

export function RegionSummary({ region }: { region: Region | null }) {
  if (!region) return null;
  return (
    <div className="inline-flex items-center gap-2 text-xs text-muted-foreground font-semibold">
      <span aria-hidden>{region.flag}</span>
      <span>{region.name.en}</span>
      {region.targetScore !== null && (
        <span className="tabular-nums">· target {region.targetScore}</span>
      )}
    </div>
  );
}
