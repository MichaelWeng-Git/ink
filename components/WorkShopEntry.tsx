"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readWork, type WorkState } from "@/lib/work-state";
import { SHOPS } from "@/lib/work-scenarios";

export default function WorkShopEntry() {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<WorkState>(() => readWork());

  useEffect(() => {
    setMounted(true);
    setState(readWork());
    const refresh = () => setState(readWork());
    window.addEventListener("ink:work", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:work", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const shifts = mounted ? state.totalShifts : 0;
  const tips = mounted ? state.totalTips : 0;
  const stars = mounted ? state.totalStars : 0;

  // Find a "recommended" shop: lowest-shift unlocked shop, or first.
  const recShop = mounted
    ? SHOPS.slice().sort((a, b) => {
        const aShifts = state.shops[a.id]?.shifts ?? 0;
        const bShifts = state.shops[b.id]?.shifts ?? 0;
        return aShifts - bShifts;
      })[0]
    : SHOPS[0];

  // Returning customer count across all shops
  const regulars = mounted
    ? Object.values(state.shops).reduce((sum, sp) => {
        return (
          sum +
          Object.values(sp.customerVisits).filter((v) => v.visits >= 2).length
        );
      }, 0)
    : 0;

  return (
    <Link
      href="/work"
      className="group block rounded-3xl border-2 overflow-hidden relative transition-all active:translate-y-1"
      style={{
        background: "linear-gradient(155deg, var(--plum-soft) 0%, var(--surface) 75%)",
        borderColor: "var(--plum)",
        boxShadow: "0 8px 18px -6px var(--plum), 0 16px 32px -12px rgba(176,102,212,0.3)",
      }}
    >
      {/* Awning stripe at the very top — like a real shop facade */}
      <div className="h-2 w-full" style={{
        background: "repeating-linear-gradient(90deg, var(--plum) 0, var(--plum) 16px, var(--plum-soft) 16px, var(--plum-soft) 32px)",
      }} />

      <span
        aria-hidden
        className="absolute -right-12 top-2 w-40 h-40 rounded-full opacity-25 pointer-events-none"
        style={{
          background: "radial-gradient(circle, var(--plum) 0%, transparent 70%)",
        }}
      />

      <div className="p-5 sm:p-6 relative">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.22em] text-plum font-bold mb-2">
              Your shop
            </div>
            <h3 className="text-2xl sm:text-[28px] font-extrabold tracking-tight leading-tight mb-1">
              {shifts === 0 ? "今天开张" : "老王不在，你看店"}
            </h3>
            <p className="text-xs text-foreground/60 leading-snug">
              {shifts === 0
                ? "聊一聊顾客，赚点小费、攒点星。"
                : `下一班：${recShop.name}`}
            </p>
          </div>

          <div className="relative shrink-0">
            <div
              className="grid place-items-center w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-plum text-white font-hanzi text-3xl sm:text-4xl group-hover:rotate-[-4deg] transition-transform"
              style={{
                fontWeight: 700,
                boxShadow: "0 7px 15px -5px var(--plum), inset 0 1px 0 rgba(255,255,255,0.25)",
              }}
              aria-hidden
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
        </div>

        {/* Currency-style stats: tip jar / stars / shifts */}
        <div className="flex items-center gap-3 flex-wrap mb-3">
          <CoinPill icon="¥" value={tips} label="小费" />
          <CoinPill icon="★" value={stars} label="星" />
          <CoinPill icon="班" value={shifts} label="班次" hanzi />
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="text-plum font-extrabold flex items-center gap-1">
            {shifts === 0 ? "开第一班" : "继续看店"}
            <span className="group-hover:translate-x-0.5 transition-transform">→</span>
          </span>
          {mounted && state.bestStarsInOneShift > 0 && (
            <span className="text-[10px] text-muted-foreground tabular-nums font-semibold">
              最佳一班 · {state.bestStarsInOneShift}★
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function CoinPill({
  icon,
  value,
  label,
  hanzi = false,
}: {
  icon: string;
  value: number | string;
  label: string;
  hanzi?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-background/85 border border-plum/30 pl-1.5 pr-3 py-1 text-sm">
      <span
        className={`grid place-items-center w-6 h-6 rounded-full bg-plum text-white text-[12px] ${
          hanzi ? "font-hanzi" : ""
        }`}
        style={{ fontWeight: 700 }}
        aria-hidden
      >
        {icon}
      </span>
      <span className="font-extrabold tabular-nums">{value}</span>
      <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-bold">
        {label}
      </span>
    </div>
  );
}
