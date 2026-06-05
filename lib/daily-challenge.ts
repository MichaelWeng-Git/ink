// Daily challenge rotation + scoring + local leaderboard.
//
// Each weekday is a different challenge type so the same people don't always
// win — vocab Mondays favor recall, reading Tuesdays favor comprehension, etc.
//
// Scoring rewards accuracy first, speed second. A perfect-but-slow run gets 70.
// A perfect-and-fast run gets 100. A 50% accuracy run can't beat 50, regardless
// of speed. This prevents pure-speed grinding.

export type ChallengeType = "vocab" | "reading" | "writing" | "mixed";

export type ChallengeRun = {
  date: string; // YYYY-MM-DD
  type: ChallengeType;
  level: number; // HSK 1-4
  score: number; // 0-100
  accuracy: number; // 0-1
  elapsedMs: number;
  completedAt: number;
};

const LABELS: Record<ChallengeType, { zh: string; en: string }> = {
  vocab:   { zh: "词汇挑战",   en: "Vocabulary" },
  reading: { zh: "阅读挑战",   en: "Reading" },
  writing: { zh: "写作挑战",   en: "Writing" },
  mixed:   { zh: "综合挑战",   en: "Mixed" },
};

// 0 = Sunday … 6 = Saturday
const ROTATION: ChallengeType[] = [
  "mixed",   // Sun
  "vocab",   // Mon
  "reading", // Tue
  "writing", // Wed
  "vocab",   // Thu
  "reading", // Fri
  "writing", // Sat
];

export function todayType(d: Date = new Date()): ChallengeType {
  return ROTATION[d.getDay()];
}

export function todayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function label(type: ChallengeType): { zh: string; en: string } {
  return LABELS[type];
}

export function dayName(d: Date = new Date()): string {
  const names = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  return names[d.getDay()];
}

/**
 * Score formula. Accuracy weighs ~70%, speed ~30%.
 * - 100% accuracy, 0 time bonus  → 70
 * - 100% accuracy, full time bonus → 100
 * - 50% accuracy, full speed       → 50
 */
export function computeScore(
  correct: number,
  total: number,
  elapsedMs: number,
  targetMs: number,
): { score: number; accuracy: number } {
  if (total === 0) return { score: 0, accuracy: 0 };
  const accuracy = correct / total;
  const speedBonus = Math.max(0, 1 - elapsedMs / targetMs);
  const raw = 100 * accuracy * (0.7 + 0.3 * speedBonus);
  return { score: Math.round(raw), accuracy };
}

// ---------- local "leaderboard" (MVP — until Supabase backend exists) ----------

const RUNS_KEY = "ink.challenge.runs.v1";
const BADGES_KEY = "ink.challenge.badges.v1";

export type Badge = {
  date: string;
  type: ChallengeType;
  level: number;
  rank: 1 | 2 | 3;
  score: number;
};

export function saveRun(run: ChallengeRun): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(RUNS_KEY);
    const arr: ChallengeRun[] = raw ? JSON.parse(raw) : [];
    arr.push(run);
    window.localStorage.setItem(RUNS_KEY, JSON.stringify(arr.slice(-200)));
  } catch {}
}

export function getMyRuns(): ChallengeRun[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(RUNS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function getMyBestToday(
  type: ChallengeType,
  date: string = todayKey(),
  level?: number,
): ChallengeRun | null {
  const mine = getMyRuns().filter(
    (r) =>
      r.date === date &&
      r.type === type &&
      (level === undefined || r.level === level),
  );
  if (mine.length === 0) return null;
  return mine.reduce((a, b) => (a.score >= b.score ? a : b));
}

export function saveBadge(b: Badge): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(BADGES_KEY);
    const arr: Badge[] = raw ? JSON.parse(raw) : [];
    // de-dupe — keep best rank per (date,type,level)
    const i = arr.findIndex(
      (x) => x.date === b.date && x.type === b.type && x.level === b.level,
    );
    if (i >= 0) {
      if (b.rank < arr[i].rank) arr[i] = b;
    } else arr.push(b);
    window.localStorage.setItem(BADGES_KEY, JSON.stringify(arr));
  } catch {}
}

export function getMyBadges(): Badge[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(BADGES_KEY) || "[]");
  } catch {
    return [];
  }
}

// ---------- aggregate stats for /challenge page ----------

export function totalCompletions(): number {
  // Unique (date, type) pairs — multiple attempts the same day count once
  const seen = new Set<string>();
  for (const r of getMyRuns()) seen.add(`${r.date}:${r.type}`);
  return seen.size;
}

export function medalCounts(): { gold: number; silver: number; bronze: number; total: number } {
  const out = { gold: 0, silver: 0, bronze: 0, total: 0 };
  for (const b of getMyBadges()) {
    out.total++;
    if (b.rank === 1) out.gold++;
    else if (b.rank === 2) out.silver++;
    else out.bronze++;
  }
  return out;
}

export type DayCell = {
  date: string;
  runs: ChallengeRun[];
  bestBadge: Badge | null;
};

export function calendarFor(daysBack: number = 30): DayCell[] {
  const runsByDate = new Map<string, ChallengeRun[]>();
  for (const r of getMyRuns()) {
    if (!runsByDate.has(r.date)) runsByDate.set(r.date, []);
    runsByDate.get(r.date)!.push(r);
  }
  const badgesByDate = new Map<string, Badge[]>();
  for (const b of getMyBadges()) {
    if (!badgesByDate.has(b.date)) badgesByDate.set(b.date, []);
    badgesByDate.get(b.date)!.push(b);
  }
  const out: DayCell[] = [];
  const now = new Date();
  for (let i = daysBack - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const date = todayKey(d);
    const runs = runsByDate.get(date) ?? [];
    const badges = badgesByDate.get(date) ?? [];
    const bestBadge =
      badges.length === 0
        ? null
        : badges.reduce((a, b) => (a.rank <= b.rank ? a : b));
    out.push({ date, runs, bestBadge });
  }
  return out;
}

export function badgesGroupedByType(): Record<ChallengeType, Badge[]> {
  const out: Record<ChallengeType, Badge[]> = {
    vocab: [],
    reading: [],
    writing: [],
    mixed: [],
  };
  for (const b of getMyBadges()) out[b.type].push(b);
  // sort by date desc within each
  for (const k of Object.keys(out) as ChallengeType[]) {
    out[k].sort((a, b) => (a.date < b.date ? 1 : -1));
  }
  return out;
}

// Real backend will populate the daily leaderboard once multiplayer ships.
// For now, return nothing — UI shows an "empty board" state instead of fake names.
// (Args kept so callers don't break — they previously seeded a deterministic list.)
export function fakeStandingsFor(
  _date: string,
  _level: number,
  _type: ChallengeType,
): { name: string; score: number }[] {
  const out: { name: string; score: number }[] = [];
  return out.sort((a, b) => b.score - a.score);
}
