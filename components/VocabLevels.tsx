"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hskCourses, type HSKCourseLevel } from "@/lib/hsk-courses";
import { readPlacement } from "@/lib/placement";
import { lessonMastery, useProgress } from "@/lib/progress";
import PlacementTest from "@/components/PlacementTest";

// One distinct color per HSK level. Hex values resolve to the actual
// CSS variable equivalent at design time — using literal hex inline
// so each tile is GUARANTEED to render its color even before Tailwind's
// arbitrary-value bag JIT-compiles. The pairs are (solid, deep) for
// background + bottom-shadow ledge.
const TILE_COLORS: Record<HSKCourseLevel, { solid: string; deep: string }> = {
  1: { solid: "#e89a3c", deep: "#b87422" }, //  honey
  2: { solid: "#1fb37b", deep: "#16855a" }, //  jade
  3: { solid: "#4aa3df", deep: "#2c7bb4" }, //  sky
  4: { solid: "#a96bd8", deep: "#7a45a8" }, //  plum
  5: { solid: "#f5b13a", deep: "#c98a18" }, //  apricot
  6: { solid: "#e87a9b", deep: "#b85075" }, //  rose
  7: { solid: "#3b8fb6", deep: "#22637f" }, //  ocean
  8: { solid: "#5fa86e", deep: "#3d7e4d" }, //  forest
  9: { solid: "#b58a55", deep: "#7a5a30" }, //  bronze
};

type TileStatus = "active" | "open" | "mastered" | "locked";

export default function VocabLevels() {
  const [mounted, setMounted] = useState(false);
  const [unlocked, setUnlocked] = useState<HSKCourseLevel>(1);
  const [testingFor, setTestingFor] = useState<HSKCourseLevel | null>(null);

  useEffect(() => {
    setMounted(true);
    setUnlocked(readPlacement().unlocked);
    const refresh = () => setUnlocked(readPlacement().unlocked);
    window.addEventListener("ink:placement", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:placement", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useProgress((p) => p);

  if (!mounted) {
    return (
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            className="aspect-square rounded-2xl border border-border bg-surface"
          />
        ))}
      </div>
    );
  }

  if (testingFor !== null) {
    return (
      <PlacementTest
        level={testingFor}
        onClose={() => setTestingFor(null)}
        onPass={() => setUnlocked(testingFor)}
      />
    );
  }

  // 3×3 grid per user request: "形式是 HSK 1-9 的九宫格, 每个单独的板块
  // 使用不同的颜色". Each tile is its level's identity color, big "HSK X",
  // tiny progress fraction. Locked tiles render muted with a 🔒. Tap a
  // locked one → placement test for that level.
  return (
    // gap-3 and a hair of pb so the heavy ledge + drop shadow on the
    // bottom row doesn't get clipped by the page's overflow-hidden.
    <div className="grid grid-cols-3 gap-3 pb-4">
      {hskCourses.map((c) => {
        let done = 0;
        for (const u of c.units) {
          for (const { grade, lesson } of u.lessons) {
            const m = lessonMastery(lesson.words, `${grade}/${lesson.id}`);
            if (m.complete) done++;
          }
        }
        const allDone = c.totalLessons > 0 && done >= c.totalLessons;

        let status: TileStatus;
        if (c.level > unlocked) status = "locked";
        else if (c.level === unlocked) status = "active";
        else status = allDone ? "mastered" : "open";

        return (
          <Tile
            key={c.level}
            level={c.level}
            done={done}
            total={c.totalLessons}
            status={status}
            onTest={() => setTestingFor(c.level)}
          />
        );
      })}
    </div>
  );
}

function Tile({
  level,
  done,
  total,
  status,
  onTest,
}: {
  level: HSKCourseLevel;
  done: number;
  total: number;
  status: TileStatus;
  onTest: () => void;
}) {
  const c = TILE_COLORS[level];
  const isLocked = status === "locked";
  const isActive = status === "active";
  const isMastered = status === "mastered";

  // Unified tile structure — locked and unlocked share the same layout
  // and BOTH carry the level's theme color. Locked tiles are just
  // muted (opacity + paler color) so the user still sees "HSK 4 is
  // plum" before unlocking it. User redirected: "每个 HSK 都是一个
  // 正方形，要有阴影，然后再加那个 HSK 的主题色".
  const inner = (
    <>
      <div
        className="text-[11px] uppercase tracking-[0.22em] font-extrabold"
        style={{ opacity: isLocked ? 0.7 : 0.9 }}
      >
        HSK
      </div>
      <div
        className="font-extrabold tabular-nums leading-none"
        style={{ fontSize: 48, opacity: isLocked ? 0.85 : 1 }}
      >
        {level}
      </div>
      <div
        className="text-[10px] font-bold tabular-nums"
        style={{ opacity: isLocked ? 0.7 : 0.95 }}
      >
        {isLocked ? "🔒 locked" : isMastered ? "✓ mastered" : `${done} / ${total}`}
      </div>
    </>
  );

  // Heavier shadow per user "要有阴影": hard ledge in the level's deep
  // color + soft ambient drop for elevation off the page. Locked tiles
  // get the same shape but with a faded color so the grid reads as one
  // 9-tile object, not 3 unlocked + 6 grey blocks.
  const shadow = isActive
    ? `0 6px 0 ${c.deep}, 0 14px 24px -8px ${c.deep}, 0 0 0 3px var(--foreground)`
    : `0 6px 0 ${c.deep}, 0 14px 24px -8px ${c.deep}`;

  const tileClass =
    "press relative aspect-square rounded-2xl flex flex-col items-center justify-center gap-1.5 text-white overflow-hidden";

  if (isLocked) {
    return (
      <button
        type="button"
        onClick={onTest}
        aria-label={`Test out HSK ${level}`}
        className={tileClass}
        style={{
          background: c.solid,
          boxShadow: shadow,
          opacity: 0.55,
        }}
      >
        {inner}
      </button>
    );
  }

  return (
    <Link
      href={`/words/hsk/${level}`}
      aria-label={`HSK ${level}, ${done} of ${total} lessons done`}
      className={tileClass}
      style={{ background: c.solid, boxShadow: shadow }}
    >
      {inner}
    </Link>
  );
}
