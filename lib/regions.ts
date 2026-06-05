"use client";

// 各地区学中文的水平参照
//
// Sources: official syllabi for the exams listed below, public sample papers,
// and HSK alignment guidance from Hanban / Chinese Testing International (2021).
// "Target HSK" is the approximate HSK level a graduate of the indicated exam
// would test into; "Target score" is the equivalent on Ink's 0–3200 中文力 scale
// (≈ cohort mean at that HSK level — see lib/mandarin-score.ts).
//
// Numbers are approximate. They're meant as a friendly "for your region, this
// is where the typical exam-passer sits" not a strict benchmark.

import type { HSKCourseLevel } from "@/lib/hsk-courses";

const KEY = "ink.region.v1";

export type RegionId =
  | "us-ap"
  | "ca-ap"
  | "uk-alevel"
  | "uk-gcse"
  | "fr-bac"
  | "de-abitur"
  | "es-eoi"
  | "sg-regular"
  | "sg-higher"
  | "hk-dse"
  | "kr-hsk"
  | "jp-cpt"
  | "au-vce"
  | "vn-hsk"
  | "th-pat"
  | "ru-hsk"
  | "id-umi"
  | "ph-hsk"
  | "ib-hl"
  | "heritage"
  | "self-study"
  | "native";

export type Region = {
  id: RegionId;
  flag: string;
  name: { zh: string; en: string };
  exam: string;             // The exam / track this row references
  targetHSK: HSKCourseLevel | null;
  targetScore: number | null;  // on 0–3200 中文力 scale (matches cohort means)
  blurb: string;
};

export const REGIONS: Region[] = [
  // ── East Asia ─────────────────────────────────────────────────
  {
    id: "sg-higher",
    flag: "🇸🇬",
    name: { zh: "新加坡 · 高级华文", en: "Singapore · Higher Chinese" },
    exam: "Higher Chinese (O-Level / A-Level)",
    targetHSK: 5,
    targetScore: 1850,
    blurb: "高级华文学生毕业 ≈ HSK 5。 Heritage-rich track.",
  },
  {
    id: "sg-regular",
    flag: "🇸🇬",
    name: { zh: "新加坡 · 普通华文", en: "Singapore · Regular Chinese" },
    exam: "O-Level Chinese",
    targetHSK: 3,
    targetScore: 1180,
    blurb: "O-Level 普通华文毕业 ≈ HSK 3。",
  },
  {
    id: "hk-dse",
    flag: "🇭🇰",
    name: { zh: "香港 · DSE 中文", en: "Hong Kong · DSE Chinese (2L)" },
    exam: "DSE Chinese (second language)",
    targetHSK: 4,
    targetScore: 1550,
    blurb: "二语 DSE 毕业 ≈ HSK 4。母语轨更高。",
  },
  {
    id: "kr-hsk",
    flag: "🇰🇷",
    name: { zh: "韩国 · 大学入学", en: "Korea · HSK for university" },
    exam: "HSK (Korean university entry)",
    targetHSK: 5,
    targetScore: 1850,
    blurb: "韩国大学中文专业入学常用 HSK 5。",
  },
  {
    id: "jp-cpt",
    flag: "🇯🇵",
    name: { zh: "日本 · 中検", en: "Japan · CPT (中検)" },
    exam: "中国語検定試験 准1級/2級",
    targetHSK: 5,
    targetScore: 1800,
    blurb: "中検 2 級 ≈ HSK 5；4 級 ≈ HSK 3。",
  },

  // ── Anglosphere ───────────────────────────────────────────────
  {
    id: "us-ap",
    flag: "🇺🇸",
    name: { zh: "美国 · AP 中文", en: "USA · AP Chinese" },
    exam: "AP Chinese Language and Culture",
    targetHSK: 4,
    targetScore: 1550,
    blurb: "AP 5 分 ≈ HSK 4。高中四年学完。",
  },
  {
    id: "ca-ap",
    flag: "🇨🇦",
    name: { zh: "加拿大 · AP / IB", en: "Canada · AP / IB Chinese" },
    exam: "AP Chinese / IB Chinese B",
    targetHSK: 4,
    targetScore: 1550,
    blurb: "AP / IB B SL 高分 ≈ HSK 4。",
  },
  {
    id: "uk-alevel",
    flag: "🇬🇧",
    name: { zh: "英国 · A-Level", en: "UK · A-Level Chinese" },
    exam: "A-Level Chinese",
    targetHSK: 5,
    targetScore: 1800,
    blurb: "A-Level A* ≈ HSK 5 入门。",
  },
  {
    id: "uk-gcse",
    flag: "🇬🇧",
    name: { zh: "英国 · GCSE", en: "UK · GCSE Chinese" },
    exam: "GCSE Chinese",
    targetHSK: 3,
    targetScore: 1180,
    blurb: "GCSE 9 ≈ HSK 3。",
  },
  {
    id: "au-vce",
    flag: "🇦🇺",
    name: { zh: "澳洲 · VCE/HSC 二语", en: "Australia · VCE/HSC (2L)" },
    exam: "VCE / HSC Chinese (second language)",
    targetHSK: 4,
    targetScore: 1500,
    blurb: "VCE Chinese 2L 毕业 ≈ HSK 4。",
  },

  // ── Europe ────────────────────────────────────────────────────
  {
    id: "fr-bac",
    flag: "🇫🇷",
    name: { zh: "法国 · Bac 中文", en: "France · Bac Chinois" },
    exam: "Baccalauréat Chinois (LV2/LV3)",
    targetHSK: 4,
    targetScore: 1550,
    blurb: "Bac LV2 高分 ≈ CEFR B1-B2 ≈ HSK 4。",
  },
  {
    id: "de-abitur",
    flag: "🇩🇪",
    name: { zh: "德国 · Abitur", en: "Germany · Abitur Chinese" },
    exam: "Abitur Chinesisch",
    targetHSK: 4,
    targetScore: 1550,
    blurb: "Abitur Leistungskurs Chinesisch ≈ HSK 4。",
  },
  {
    id: "es-eoi",
    flag: "🇪🇸",
    name: { zh: "西班牙 · EOI 中文", en: "Spain · EOI Chinese (B2)" },
    exam: "EOI Chino B2",
    targetHSK: 4,
    targetScore: 1500,
    blurb: "EOI B2 证书 ≈ HSK 4。",
  },

  // ── Southeast Asia ────────────────────────────────────────────
  {
    id: "vn-hsk",
    flag: "🇻🇳",
    name: { zh: "越南 · HSK", en: "Vietnam · HSK track" },
    exam: "HSK (Vietnam Chinese university entry)",
    targetHSK: 4,
    targetScore: 1500,
    blurb: "越南大学中文专业入学常用 HSK 4。",
  },
  {
    id: "th-pat",
    flag: "🇹🇭",
    name: { zh: "泰国 · PAT 7.4", en: "Thailand · PAT 7.4 Chinese" },
    exam: "PAT 7.4 Chinese",
    targetHSK: 3,
    targetScore: 1180,
    blurb: "PAT 7.4 高分 ≈ HSK 3。",
  },
  {
    id: "id-umi",
    flag: "🇮🇩",
    name: { zh: "印尼 · 大学华文", en: "Indonesia · UMI Chinese" },
    exam: "UMI (Ujian Mandarin Internasional)",
    targetHSK: 3,
    targetScore: 1180,
    blurb: "UMI 中级 ≈ HSK 3。",
  },
  {
    id: "ph-hsk",
    flag: "🇵🇭",
    name: { zh: "菲律宾 · HSK", en: "Philippines · HSK track" },
    exam: "HSK",
    targetHSK: 3,
    targetScore: 1180,
    blurb: "学校中文课程通常对标 HSK 3。",
  },

  // ── Special tracks ────────────────────────────────────────────
  {
    id: "ib-hl",
    flag: "🌐",
    name: { zh: "IB · 中文 B HL", en: "IB · Chinese B HL" },
    exam: "IB Chinese B Higher Level",
    targetHSK: 5,
    targetScore: 1900,
    blurb: "IB Chinese B HL 7 分 ≈ HSK 5。",
  },
  {
    id: "ru-hsk",
    flag: "🇷🇺",
    name: { zh: "俄罗斯 · HSK", en: "Russia · HSK track" },
    exam: "HSK",
    targetHSK: 4,
    targetScore: 1550,
    blurb: "大学中文系入学 ≈ HSK 4。",
  },
  {
    id: "heritage",
    flag: "👨‍👩‍👧",
    name: { zh: "海外华裔", en: "Heritage learner" },
    exam: "—",
    targetHSK: 5,
    targetScore: 1900,
    blurb: "家里讲中文，认字补课型。范围 HSK 4-7。",
  },
  {
    id: "native",
    flag: "🇨🇳",
    name: { zh: "中国大陆 · 母语", en: "Mainland · Native speaker" },
    exam: "—",
    targetHSK: 9,
    targetScore: 2800,
    blurb: "母语者 — 写作 / 古文 / 成语 全开。",
  },
  {
    id: "self-study",
    flag: "🌍",
    name: { zh: "自学 · 无考试", en: "Self-study · no exam" },
    exam: "—",
    targetHSK: null,
    targetScore: null,
    blurb: "按自己节奏走。不需要参照线。",
  },
];

// ── Storage ──────────────────────────────────────────────────────

export function readRegion(): RegionId | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(KEY);
    if (!v) return null;
    if (REGIONS.some((r) => r.id === v)) return v as RegionId;
    return null;
  } catch {
    return null;
  }
}

export function writeRegion(id: RegionId) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, id);
    window.dispatchEvent(new Event("ink:region"));
  } catch {}
}

export function clearRegion() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
    window.dispatchEvent(new Event("ink:region"));
  } catch {}
}

export function getRegion(id: RegionId | null): Region | null {
  if (!id) return null;
  return REGIONS.find((r) => r.id === id) ?? null;
}
