"use client";

import Link from "next/link";
import { hapticTap } from "@/lib/haptic";

/**
 * Kahoot-style colorful hero — two big bold tiles that promise the
 * core daily loop. User: "现在感觉有点太空了, 我记得之前是要把它
 * 做成像 Kahoot 一样风格的".
 *
 * Why two big bright tiles:
 *   - Single CTA = boring website. Eight CTAs = paralysis.
 *   - Two tiles with strong color + giant hanzi reads as a Kahoot
 *     menu where the user picks their lane. Each tile has hard
 *     ledge shadow + big hanzi watermark + small lower-right tag.
 *   - Press dip is global (.press) so they feel like real buttons.
 */
export default function TodayHero() {
  // Was a two-tile grid ("Today's lesson" + "Quick game"). The lesson
  // tile got cut — user: "delete the today's lesson, it's a bit
  // useless because the lesson is below that". Fair: the lesson path
  // IS the page; a button pointing at the thing directly under it was
  // noise. What remains is the one tile that leads somewhere else —
  // a compact full-width game banner.
  return (
    <section className="mb-5">
      <Link
        href="/game"
        onClick={hapticTap}
        className="press relative block rounded-3xl overflow-hidden text-white text-left"
        style={{
          minHeight: 88,
          background: "linear-gradient(140deg, #5b8def 0%, #2c5fb0 100%)",
          boxShadow: "0 5px 0 #1f4583, 0 14px 28px -10px rgba(13,17,36,0.35)",
          border: "2px solid #1f4583",
        }}
      >
        {/* Big watermark hanzi — Kahoot-style giant background glyph. */}
        <span
          aria-hidden
          className="absolute font-hanzi select-none pointer-events-none"
          style={{
            fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
            fontSize: 120,
            right: -8,
            top: -26,
            color: "rgba(255,255,255,0.18)",
            lineHeight: 0.85,
            letterSpacing: "-0.06em",
            fontWeight: 700,
          }}
        >
          戏
        </span>
        {/* Soft top sheen */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0"
          style={{
            height: "55%",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 100%)",
          }}
        />
        <div className="relative flex items-center justify-between gap-3 px-4 py-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.32em] font-extrabold opacity-80 mb-0.5">
              Break time
            </div>
            <div className="text-lg font-extrabold leading-tight tracking-tight">
              Quick game
            </div>
          </div>
          <span
            aria-hidden
            className="shrink-0 grid place-items-center rounded-full text-[15px]"
            style={{
              width: 36,
              height: 36,
              background: "rgba(255,255,255,0.18)",
              border: "1.5px solid rgba(255,255,255,0.35)",
            }}
          >
            →
          </span>
        </div>
      </Link>
    </section>
  );
}
