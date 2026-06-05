"use client";

import Link from "next/link";
import { Camera } from "lucide-react";

/**
 * Tiny entry-point card on /today that points at /lens. Compact —
 * single line + camera icon — so it doesn't eat space the way a
 * full hero would. Sits unobtrusively in the page flow.
 */
export default function LensQuickCard() {
  return (
    <Link
      href="/lens"
      className="press flex items-center gap-3 mb-4 px-4 py-3 rounded-2xl text-white"
      style={{
        background:
          "linear-gradient(135deg, var(--plum) 0%, var(--plum-deep) 100%)",
        boxShadow: "0 10px 24px -10px var(--plum-deep)",
      }}
    >
      <span
        className="grid place-items-center w-9 h-9 rounded-xl shrink-0"
        style={{ background: "rgba(255,255,255,0.18)" }}
      >
        <Camera className="w-5 h-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-extrabold tracking-tight leading-tight">
          Lens
        </div>
        <div className="text-[11px] opacity-85 leading-snug truncate">
          Point at anything — learn its Chinese name
        </div>
      </div>
      <span aria-hidden className="text-white/70 text-sm">
        →
      </span>
    </Link>
  );
}
