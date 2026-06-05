"use client";

// Persistent state for the work sim. The shop is a long-term project — stats
// accumulate across sessions, customer relationships build up, tips compound.

const KEY = "ink.work.v1";

export type WorkState = {
  totalShifts: number;
  totalTips: number;
  totalStars: number;
  totalCorrectReplies: number;
  totalReplies: number;
  bestStarsInOneShift: number;
  shops: Record<string, ShopProgress>;
  lastShiftAt: number | null;
};

export type ShopProgress = {
  shifts: number;
  totalTips: number;
  bestStars: number;
  customerVisits: Record<string, CustomerHistory>;
};

export type CustomerHistory = {
  visits: number;
  bestStars: number;
  lastStars: number;
};

const DEFAULT: WorkState = {
  totalShifts: 0,
  totalTips: 0,
  totalStars: 0,
  totalCorrectReplies: 0,
  totalReplies: 0,
  bestStarsInOneShift: 0,
  shops: {},
  lastShiftAt: null,
};

export function readWork(): WorkState {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const parsed = JSON.parse(raw) as WorkState;
    return { ...DEFAULT, ...parsed };
  } catch {
    return DEFAULT;
  }
}

function writeWork(s: WorkState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event("ink:work"));
  } catch {}
}

export type ShiftResult = {
  shopId: string;
  tips: number;
  stars: number;
  correctReplies: number;
  totalReplies: number;
  customerResults: Array<{
    customerId: string;
    stars: number;
  }>;
};

export function recordShift(r: ShiftResult): WorkState {
  const s = readWork();
  const prevShop = s.shops[r.shopId] ?? {
    shifts: 0,
    totalTips: 0,
    bestStars: 0,
    customerVisits: {},
  };

  // Customer visits
  const customerVisits = { ...prevShop.customerVisits };
  for (const cr of r.customerResults) {
    const prev = customerVisits[cr.customerId] ?? {
      visits: 0,
      bestStars: 0,
      lastStars: 0,
    };
    customerVisits[cr.customerId] = {
      visits: prev.visits + 1,
      bestStars: Math.max(prev.bestStars, cr.stars),
      lastStars: cr.stars,
    };
  }

  const updatedShop: ShopProgress = {
    shifts: prevShop.shifts + 1,
    totalTips: prevShop.totalTips + r.tips,
    bestStars: Math.max(prevShop.bestStars, r.stars),
    customerVisits,
  };

  const next: WorkState = {
    totalShifts: s.totalShifts + 1,
    totalTips: s.totalTips + r.tips,
    totalStars: s.totalStars + r.stars,
    totalCorrectReplies: s.totalCorrectReplies + r.correctReplies,
    totalReplies: s.totalReplies + r.totalReplies,
    bestStarsInOneShift: Math.max(s.bestStarsInOneShift, r.stars),
    shops: { ...s.shops, [r.shopId]: updatedShop },
    lastShiftAt: Date.now(),
  };
  writeWork(next);
  return next;
}

export function resetWork(): void {
  writeWork(DEFAULT);
}
