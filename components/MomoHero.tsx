"use client";

import Link from "next/link";
import InkBuddy from "@/components/InkBuddy";

/**
 * Big ink-blue hero for /momo. The InkBuddy is the main visual; the CTA is
 * "open today's letter". Unified to breeze across all page heroes.
 */
export default function MomoHero() {
  return (
    <Link
      href="/momo/diary"
      className="card-float glass-pill-filled group block rounded-[28px] text-white p-7 sm:p-9"
    >
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-[0.22em] text-white/75 mb-3 font-bold">
            墨 · Mò Mò · 你的宠物
          </div>

          <h2 className="text-3xl sm:text-[36px] font-extrabold tracking-tight leading-tight mb-3">
            Read today&apos;s letter.
          </h2>

          <p className="text-white/85 text-sm sm:text-base leading-relaxed max-w-md mb-6">
            Mò Mò writes a tiny diary every day, using words from your deck.
            You&apos;re the friend who reads.
          </p>

          <span className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-white text-breeze-deep text-sm font-extrabold tracking-tight group-hover:scale-[1.02] transition-transform">
            Open the letter →
          </span>
        </div>

        <div className="shrink-0 hidden sm:block">
          <InkBuddy size={140} mood="happy" tint="rgba(255,255,255,0.92)" />
        </div>
      </div>
    </Link>
  );
}
