"use client";

import { useEffect, useMemo, useState } from "react";
import { giftKindLabel, pickGiftForDay, type Gift } from "@/lib/daily-gift";

function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const KIND_TINT: Record<Gift["kind"], { bg: string; ink: string }> = {
  idiom: { bg: "color-mix(in oklab, var(--apricot) 16%, var(--surface))", ink: "var(--apricot-deep)" },
  saying: { bg: "color-mix(in oklab, var(--jade) 14%, var(--surface))", ink: "var(--jade-deep)" },
  poem: { bg: "color-mix(in oklab, var(--rose) 14%, var(--surface))", ink: "var(--rose-deep)" },
  proverb: { bg: "color-mix(in oklab, var(--sky) 14%, var(--surface))", ink: "var(--sky-deep)" },
};

/**
 * Today's small gift — a single proverb / idiom / poem fragment / saying,
 * picked deterministically by date so it changes every day but stays the
 * same all day. The card has no CTA; it's a thing to read, not click.
 * Different gift kinds get different tints — same shape, different shirts.
 */
export default function DailyGift() {
  const [day, setDay] = useState("");
  useEffect(() => setDay(localDay()), []);

  const gift = useMemo<Gift | null>(() => {
    if (!day) return null;
    return pickGiftForDay(day);
  }, [day]);

  if (!gift) {
    return (
      <div className="card-float rounded-2xl bg-surface/40 px-4 py-4 min-h-[120px]" />
    );
  }

  const tint = KIND_TINT[gift.kind];
  const label = giftKindLabel(gift.kind);

  return (
    <section
      className="card-float rounded-2xl px-4 py-3.5"
      style={{ background: tint.bg }}
    >
      <div className="flex items-center justify-between mb-2">
        <div
          className="text-[10px] uppercase tracking-[0.22em] font-bold"
          style={{ color: tint.ink }}
        >
          {label.zh} · {label.en}
        </div>
        <div className="text-[9px] uppercase tracking-[0.22em] text-muted-foreground font-semibold">
          今日小礼
        </div>
      </div>

      <p
        className="font-hanzi text-[17px] leading-[28px] text-foreground/95"
        style={{ fontWeight: 500 }}
      >
        {gift.hanzi}
      </p>
      <p className="text-[11px] text-muted-foreground tabular-nums mt-1.5 leading-snug">
        {gift.pinyin}
      </p>
      <p className="text-xs text-foreground/75 italic mt-1 leading-snug">
        {gift.english}
      </p>
      {gift.note && (
        <p className="text-[10px] text-muted-foreground mt-2 leading-snug">
          {gift.note}
        </p>
      )}
    </section>
  );
}
