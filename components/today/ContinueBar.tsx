"use client";

import Link from "next/link";
import { read, useProgress } from "@/lib/progress";
import { nextLessonFromProgress } from "@/lib/today";
import { sessionMeta } from "@/lib/session";
import { tintFor } from "@/lib/level-tint";
import type { HSKCourseLevel } from "@/lib/hsk-courses";

/**
 * The "noGPT-style obvious main function" bar. A fixed strip across the
 * bottom of /today that always shows the next thing to do, in big-tap
 * form, no matter where you've scrolled in the path. Mirrors patterns
 * from Calm ("Start session"), Strava ("Start activity"), ChatGPT
 * (the persistent input bar) — apps where one action dominates and
 * never goes out of view.
 *
 * Anatomy:
 *   ┌──────────────────────────────────────────────┐
 *   │ [你]  Hello & Me · 3 new            [Start →]│
 *   └──────────────────────────────────────────────┘
 *
 * Positioned above the mobile BottomTabBar (which is at bottom-0).
 * On desktop, sits at bottom-4 right-4 (inside the content column)
 * so it doesn't span across the sidebar.
 */
export default function ContinueBar() {
  const meta = useProgress(() => sessionMeta());
  const next = useProgress(() => nextLessonFromProgress(read()));

  // useProgress is hydration-safe — its initial selector(empty) call gives us
  // a valid `next` even before localStorage is read, so we don't need a
  // mounted gate. If nextLessonFromProgress somehow returns nothing, skip.
  if (!next) return null;

  const visualHanzi = next.lesson.words[0]?.hanzi[0] ?? "始";
  const tint = tintFor(next.grade.number as HSKCourseLevel);
  const href = `/grade/${next.grade.number}/${next.lesson.id}`;
  const sub =
    meta.reviewCount > 0 && meta.newCount > 0
      ? `${meta.reviewCount} review · ${meta.newCount} new`
      : meta.reviewCount > 0
        ? `${meta.reviewCount} review${meta.reviewCount === 1 ? "" : "s"} due`
        : meta.newCount > 0
          ? `${meta.newCount} new card${meta.newCount === 1 ? "" : "s"}`
          : "Open the lesson";

  return (
    <>
      {/* Spacer so the path's last node doesn't hide behind the bar */}
      <div className="h-24 lg:h-20" aria-hidden />

      <div
        className="fixed left-0 right-0 z-20 px-3 pointer-events-none"
        style={{
          // mobile: sit above the floating navy tab capsule (≈12px gap +
          // ~70px pill). desktop: the sidebar replaces the tab bar so it
          // can sit lower, but this offset is harmless there.
          bottom: "calc(env(safe-area-inset-bottom, 0px) + 96px)",
        }}
      >
        <div className="mx-auto max-w-md md:max-w-2xl lg:max-w-3xl md:ml-auto md:mr-auto lg:ml-[calc(14rem+1.5rem)] lg:mr-6 lg:max-w-[calc(100%-15.5rem)]">
          <Link
            href={href}
            className="pointer-events-auto card-float-lg group flex items-center gap-3 rounded-full bg-foreground text-background px-3 py-2 sm:px-4 sm:py-2.5 hover:brightness-110 active:scale-[0.98] transition-all"
            style={{
              // a hint of breeze glow under the bar so it pops off the cream page
              boxShadow: "0 8px 18px -6px color-mix(in oklab, black 35%, transparent), 0 18px 40px -14px color-mix(in oklab, var(--breeze) 50%, transparent)",
            }}
          >
            <div
              aria-hidden
              className="grid place-items-center w-11 h-11 rounded-full font-hanzi text-xl leading-none shrink-0 select-none"
              style={{
                background: tint.solid,
                color: "white",
                fontWeight: 700,
                boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.18)",
              }}
            >
              {visualHanzi}
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-[0.22em] text-background/65 font-extrabold leading-none">
                CONTINUE
              </div>
              <div className="text-sm font-extrabold tracking-tight truncate leading-tight mt-0.5">
                {next.lesson.title}
              </div>
              <div className="text-[10px] text-background/55 truncate mt-0.5">
                {sub}
              </div>
            </div>

            <div
              className="shrink-0 grid place-items-center h-11 px-4 rounded-full text-white text-sm font-extrabold tracking-tight group-hover:scale-[1.02] transition-transform"
              style={{
                background: tint.solid,
                boxShadow: "inset 0 -1px 0 color-mix(in oklab, black 12%, transparent)",
              }}
            >
              开始 →
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}
