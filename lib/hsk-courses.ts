// Reorganizes the `grades` curriculum into 4 HSK-level "courses", each
// containing units (from the source grade) and lessons (filtered to that HSK).
//
// The original `grades` array is theme-based; lessons within a single grade
// can target different HSK levels. For a Duolingo-style "course" hierarchy we
// pivot the data: HSK level → unit (grade.title) → lessons (that grade's
// lessons with matching hsk).

import { grades, type Grade, type Lesson, type Word } from "@/lib/curriculum";
import { decks } from "@/lib/hsk-decks";

export type HSKCourseLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type HSKUnit = {
  unitId: string; // e.g. "1" for grade 1
  gradeNumber: number;
  gradeHanzi: string;
  title: string;
  chineseTitle: string;
  tagline: string;
  lessons: Array<{ grade: number; lesson: Lesson }>;
};

export type HSKCourse = {
  level: HSKCourseLevel;
  chineseLabel: string; // "汉语水平考试 一级" style
  tagline: string;
  units: HSKUnit[];
  totalLessons: number;
  totalWords: number;
};

const COURSE_META: Record<HSKCourseLevel, { tagline: string; chineseLabel: string }> = {
  1: {
    tagline: "你好 · 150 essentials. Hello, family, food, days.",
    chineseLabel: "一级 · Beginner I",
  },
  2: {
    tagline: "再见 · 300 words. Talk about colors, body, plans.",
    chineseLabel: "二级 · Beginner II",
  },
  3: {
    tagline: "怎么样 · 600 words. Express opinions, ask why.",
    chineseLabel: "三级 · Intermediate I",
  },
  4: {
    tagline: "其实 · 1200 words. Discuss ideas, not just facts.",
    chineseLabel: "四级 · Intermediate II",
  },
  5: {
    tagline: "然而 · Read newspapers. Argue a point. Watch a drama.",
    chineseLabel: "五级 · Advanced I",
  },
  6: {
    tagline: "毕竟 · Novels, essays, debates. Sound like an adult.",
    chineseLabel: "六级 · Advanced II",
  },
  7: {
    tagline: "鉴于 · Academic prose, legal text, news depth.",
    chineseLabel: "七级 · Proficient I",
  },
  8: {
    tagline: "倘若 · Classical echoes, technical writing, rhetoric.",
    chineseLabel: "八级 · Proficient II",
  },
  9: {
    tagline: "斐然 · Near-native. Literature, philosophy, satire.",
    chineseLabel: "九级 · Mastery",
  },
};

function buildCourse(level: HSKCourseLevel): HSKCourse {
  const units: HSKUnit[] = [];
  let totalLessons = 0;
  let totalWords = 0;

  for (const g of grades as Grade[]) {
    const matching = g.lessons.filter((l) => l.hsk === level);
    if (matching.length === 0) continue;
    const lessons = matching.map((l) => ({ grade: g.number, lesson: l }));
    units.push({
      unitId: String(g.number),
      gradeNumber: g.number,
      gradeHanzi: g.hanziNumeral,
      title: g.title,
      chineseTitle: g.chineseTitle,
      tagline: g.tagline,
      lessons,
    });
    totalLessons += matching.length;
    for (const l of matching) totalWords += l.words.length;
  }

  // Fallback for levels with no grade-based lessons (HSK 5–9): synthesize
  // lesson packs from the level's deck so the course path actually has nodes.
  if (units.length === 0) {
    const auto = buildAutoUnit(level);
    if (auto) {
      units.push(auto);
      totalLessons = auto.lessons.length;
      totalWords = auto.lessons.reduce((s, l) => s + l.lesson.words.length, 0);
    }
  }

  return {
    level,
    chineseLabel: COURSE_META[level].chineseLabel,
    tagline: COURSE_META[level].tagline,
    units,
    totalLessons,
    totalWords,
  };
}

// ── Synthetic lesson packs from the HSK deck ────────────────────
//
// For levels where the theme-based curriculum has no lessons yet (HSK 5–9),
// we chunk the deck into ~10-word "packs" so the lesson path stays walkable.
// Each pack gets a 2-character title pulled from its first word's hanzi, plus
// a 3-word English preview as subtitle.

const PACK_SIZE = 10;

// Grade numbers reserved for auto-generated HSK 5–9 packs. Picked outside the
// 1–9 grade space used by curriculum.ts so lesson keys don't collide.
const AUTO_GRADE_BASE = 100;

function buildAutoUnit(level: HSKCourseLevel): HSKUnit | null {
  const deck = decks.find((d) => d.hsk === level);
  if (!deck || deck.words.length === 0) return null;

  const lessons: Array<{ grade: number; lesson: Lesson }> = [];
  const autoGrade = AUTO_GRADE_BASE + level;

  for (let i = 0; i < deck.words.length; i += PACK_SIZE) {
    const chunk: Word[] = deck.words.slice(i, i + PACK_SIZE);
    const idx = Math.floor(i / PACK_SIZE) + 1;
    const preview = chunk
      .slice(0, 3)
      .map((w) => w.english.split(/[;,]/)[0]?.trim())
      .filter(Boolean)
      .join(" · ");
    const firstChar = chunk[0]?.hanzi?.slice(0, 1) ?? "册";
    lessons.push({
      grade: autoGrade,
      lesson: {
        id: `pack-${level}-${idx}`,
        title: `Pack ${idx}`,
        subtitle: preview || `${chunk.length} words`,
        hsk: level,
        words: chunk,
      },
    });
    void firstChar; // reserved for future per-pack icon
  }

  return {
    unitId: `auto-${level}`,
    gradeNumber: autoGrade,
    gradeHanzi: COURSE_META[level].chineseLabel.split(" ")[0] ?? "册",
    title: `HSK ${level} core`,
    chineseTitle: COURSE_META[level].chineseLabel,
    tagline: COURSE_META[level].tagline,
    lessons,
  };
}

export const hskCourses: HSKCourse[] = [
  buildCourse(1),
  buildCourse(2),
  buildCourse(3),
  buildCourse(4),
  buildCourse(5),
  buildCourse(6),
  buildCourse(7),
  buildCourse(8),
  buildCourse(9),
];

export function getHskCourse(level: HSKCourseLevel): HSKCourse | undefined {
  return hskCourses.find((c) => c.level === level);
}

export function firstLessonOfCourse(course: HSKCourse): { grade: number; lesson: Lesson } | null {
  for (const u of course.units) {
    for (const e of u.lessons) return { grade: e.grade, lesson: e.lesson };
  }
  return null;
}

// Lookup a synthetic auto-generated lesson (HSK 5–9 packs).
export function findAutoLesson(
  grade: number,
  lessonId: string,
): { lesson: Lesson; level: HSKCourseLevel } | null {
  if (grade < AUTO_GRADE_BASE) return null;
  const level = (grade - AUTO_GRADE_BASE) as HSKCourseLevel;
  if (![5, 6, 7, 8, 9].includes(level)) return null;
  const course = hskCourses.find((c) => c.level === level);
  if (!course) return null;
  for (const u of course.units) {
    for (const e of u.lessons) {
      if (e.lesson.id === lessonId) return { lesson: e.lesson, level };
    }
  }
  return null;
}

// Iterate every (grade, lesson) including auto-generated packs.
export function allAutoLessons(): Array<{ grade: number; lessonId: string }> {
  const out: Array<{ grade: number; lessonId: string }> = [];
  for (const c of hskCourses) {
    if (![5, 6, 7, 8, 9].includes(c.level)) continue;
    for (const u of c.units) {
      for (const e of u.lessons) {
        out.push({ grade: e.grade, lessonId: e.lesson.id });
      }
    }
  }
  return out;
}
