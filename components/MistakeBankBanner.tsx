"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { mistakeCount, useProgress } from "@/lib/progress";

export default function MistakeBankBanner() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = useProgress((p) =>
    Object.keys(p.mistakes ?? {}).length,
  );

  if (!mounted) return null;
  const n = mounted ? count : mistakeCount();
  if (n === 0) return null;

  return (
    <Link
      href="/mistakes"
      className="group block rounded-2xl border border-cinnabar/30 bg-cinnabar-soft/20 px-4 py-3 hover:border-cinnabar/60 transition-colors"
    >
      <div className="flex items-center gap-3.5">
        <span
          aria-hidden
          className="font-hanzi text-3xl text-cinnabar-deep leading-none shrink-0"
          style={{ fontWeight: 700 }}
        >
          错
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-[0.22em] text-cinnabar-deep font-bold mb-0.5">
            Mistake bank
          </div>
          <div className="text-sm sm:text-base font-extrabold tracking-tight">
            {n} {n === 1 ? "word needs" : "words need"} a second look
          </div>
        </div>
        <span className="text-cinnabar-deep group-hover:translate-x-1 transition-transform text-lg shrink-0">
          →
        </span>
      </div>
    </Link>
  );
}
