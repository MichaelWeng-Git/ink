"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import WorkSession from "@/components/WorkSession";
import BackButton from "@/components/ui/BackButton";
import { SHOPS } from "@/lib/work-scenarios";
import { readWork, type WorkState } from "@/lib/work-state";

export default function WorkPage() {
  const [shopId, setShopId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<WorkState>(() => readWork());

  useEffect(() => {
    setMounted(true);
    setState(readWork());
    // User: "进入这个页面之后会自动下滑到 Pick a shop". Browser scroll
    // restoration was carrying over a previous scroll position. Reset
    // to the top on every mount.
    window.scrollTo(0, 0);
    const refresh = () => setState(readWork());
    window.addEventListener("ink:work", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:work", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const shop = shopId ? SHOPS.find((s) => s.id === shopId) : null;

  if (shop) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-6 sm:py-10">
        {/* Yellow back to shop picker — user "每个返回键都要做成
            黄色的". The intermediate "← 选店" gray link couldn't
            actually leave /work, so user got stuck inside Shop. */}
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShopId(null)}
            className="press inline-flex items-center gap-2 h-12 px-6 rounded-full text-white text-base font-extrabold tracking-tight"
            style={{
              background: "var(--cinnabar)",
              boxShadow: "0 5px 0 var(--cinnabar-deep)",
            }}
          >
            ← 选店
          </button>
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold">
            Work shift
          </div>
        </div>
        <WorkSession shop={shop} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-6 sm:py-10">
      {/* Yellow back at the very top of the Shop page so the user can
          escape back to /game. The previous design had no exit at all —
          you could enter Shop but not leave. */}
      <div className="mb-4">
        <BackButton fallbackHref="/game" label="Back" variant="pill" />
      </div>
      {/* Editorial hero — same drop-cap pattern as TodayHero */}
      <article
        className="rounded-3xl bg-surface p-6 sm:p-8 mb-6"
        style={{
          border: "1px solid var(--border)",
          borderLeft: "4px solid var(--plum)",
          boxShadow: "0 5px 9px -3px var(--border)",
        }}
      >
        <div className="text-[10px] uppercase tracking-[0.32em] text-plum font-extrabold mb-3">
          WORKPLACE
        </div>
        <div className="flex items-end gap-5 mb-3">
          <div
            aria-hidden
            className="font-hanzi leading-none shrink-0"
            style={{
              fontSize: "clamp(80px, 18vw, 128px)",
              fontWeight: 700,
              color: "var(--foreground)",
              letterSpacing: "-0.04em",
            }}
          >
            铺
          </div>
          <div className="pb-2">
            <h1 className="text-[26px] sm:text-[32px] font-extrabold tracking-tight leading-[1.05] mb-1.5">
              你的小店
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
              长期经营。每一班的小费、星数、顾客都会累计。慢慢做，
              你和小镇的人会越来越熟。
            </p>
          </div>
        </div>

        {/* Inline stats row, no boxed grid */}
        <div
          className="mt-4 pt-4 flex items-center justify-between gap-2 flex-wrap text-[11px] font-bold tabular-nums text-muted-foreground"
          style={{ borderTop: "1px dashed var(--border)" }}
        >
          <InlineStat label="班次" value={mounted ? state.totalShifts : 0} />
          <span className="text-foreground/20">·</span>
          <InlineStat label="小费" value={mounted ? `¥${state.totalTips}` : "¥0"} />
          <span className="text-foreground/20">·</span>
          <InlineStat label="星" value={mounted ? state.totalStars : 0} />
          <span className="text-foreground/20">·</span>
          <InlineStat label="单回合最佳" value={mounted ? state.bestStarsInOneShift : 0} />
        </div>
      </article>

      {/* Shops */}
      <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-3">
        Pick a shop
      </div>
      <ol className="space-y-3">
        {SHOPS.map((s) => {
          const progress = state.shops[s.id];
          const maxStars = s.customers.length * 3;
          const bestStars = progress?.bestStars ?? 0;
          const pct = maxStars === 0 ? 0 : (bestStars / maxStars) * 100;
          const regulars = progress
            ? Object.values(progress.customerVisits).filter((v) => v.visits >= 2).length
            : 0;
          const visited = !!progress;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setShopId(s.id)}
                className="w-full text-left rounded-3xl border-2 bg-surface p-5 sm:p-6 transition-all active:translate-y-1 group relative overflow-hidden"
                style={{
                  borderColor: "var(--plum)",
                  boxShadow: "0 7px 15px -5px var(--plum), 0 14px 28px -14px rgba(176,102,212,0.25)",
                }}
              >
                {/* Awning stripe */}
                <span
                  aria-hidden
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{
                    background:
                      "repeating-linear-gradient(90deg, var(--plum) 0, var(--plum) 12px, var(--plum-soft) 12px, var(--plum-soft) 24px)",
                  }}
                />

                <div className="flex items-center gap-4 mb-3">
                  <div className="relative shrink-0">
                    <div
                      className="grid place-items-center w-16 h-16 rounded-2xl bg-plum text-white font-hanzi text-3xl group-hover:rotate-[-4deg] transition-transform"
                      style={{
                        boxShadow: "0 6px 12px -4px var(--plum), inset 0 1px 0 rgba(255,255,255,0.25)",
                        fontWeight: 700,
                      }}
                    >
                      店
                    </div>
                    {regulars > 0 && (
                      <div
                        className="absolute -bottom-2 -right-2 grid place-items-center min-w-6 h-6 px-1.5 rounded-full bg-cinnabar text-white text-[10px] font-extrabold border-2 border-surface"
                        title={`${regulars} 位老熟客`}
                      >
                        {regulars}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                      <span className="text-[10px] uppercase tracking-[0.22em] text-plum font-extrabold">
                        HSK {s.hskLevel}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-semibold">
                        · {s.customers.length} 位顾客
                      </span>
                      {visited && progress && (
                        <span className="text-[10px] text-muted-foreground font-semibold tabular-nums">
                          · {progress.shifts} {progress.shifts === 1 ? "班" : "班"} · ¥{progress.totalTips}
                        </span>
                      )}
                      {!visited && (
                        <span className="ml-1 inline-block text-[9px] uppercase tracking-[0.18em] font-extrabold px-1.5 py-0.5 rounded-full bg-jade-soft/60 text-jade-deep">
                          New
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold tracking-tight mb-1">
                      {s.name}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-snug">
                      {s.blurb}
                    </p>
                  </div>
                  <span className="text-plum/70 group-hover:text-plum group-hover:translate-x-1 transition-all text-xl shrink-0 self-center">
                    →
                  </span>
                </div>

                {/* Star progress bar */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-plum transition-all duration-700 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-extrabold tabular-nums whitespace-nowrap text-foreground/80">
                    <span className="text-plum">★</span> {bestStars}
                    <span className="text-muted-foreground/70"> / {maxStars}</span>
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 text-center">
        <Link
          href="/today"
          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 font-semibold"
        >
          ← 回 Today
        </Link>
      </div>
    </div>
  );
}

function InlineStat({ label, value }: { label: string; value: number | string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="text-foreground text-base font-extrabold leading-none">{value}</span>
      <span className="text-[10px] uppercase tracking-[0.22em]">{label}</span>
    </span>
  );
}
