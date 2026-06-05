import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";
export const maxDuration = 20;

/**
 * Daily Pulse — one fresh Chinese sentence per day, sized to the
 * user's HSK level. The point isn't trivia; it's that every time the
 * user opens /today, there's something NEW to glance at. Duolingo's
 * weak spot is static content — we exploit that.
 *
 * Shape:
 *   GET /api/daily-pulse?level=2&date=2026-06-05
 *   → { hanzi, pinyin, en, topic }
 *
 * Caching:
 *   - In-memory map keyed by `${date}:${level}` — generated once per
 *     day per level. Survives the lifetime of the serverless instance.
 *     Vercel warm starts share it; cold starts regenerate (fine — that's
 *     still ≤ 1 LLM call per day per level per instance).
 *   - Client also caches in localStorage for 24h to skip the round-trip.
 *
 * Why Haiku 4.5: fast (under 1s), cheap (1/5 of Sonnet), good enough
 * for one-sentence generation at HSK-constrained vocabulary.
 */

type Pulse = {
  hanzi: string;
  pinyin: string;
  en: string;
  topic: string;
};

// In-memory cache. Map<"YYYY-MM-DD:LEVEL", Pulse>. Stays warm across
// requests on the same Vercel instance — most days only one call ever
// hits the LLM per level.
const cache = new Map<string, Pulse>();

function todayKey(): string {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const TOPICS = [
  "weather", "food", "travel", "technology", "sports",
  "music", "movies", "weekend plans", "feelings", "hobbies",
  "city life", "family", "study tips", "work life", "shopping",
  "festivals", "internet trends",
];

function pickTopic(date: string, level: number): string {
  // Deterministic so same date+level always picks the same topic.
  let h = 0;
  for (const c of `${date}:${level}`) h = (h * 31 + c.charCodeAt(0)) | 0;
  return TOPICS[Math.abs(h) % TOPICS.length];
}

function parsePulse(text: string, fallbackTopic: string): Pulse | null {
  // Try fenced JSON, greedy, or first/last brace strategies.
  const tryParse = (s: string) => {
    try {
      const obj = JSON.parse(s);
      if (!obj.hanzi || !obj.pinyin || !obj.en) return null;
      return {
        hanzi: String(obj.hanzi).slice(0, 200),
        pinyin: String(obj.pinyin).slice(0, 300),
        en: String(obj.en).slice(0, 300),
        topic: String(obj.topic || fallbackTopic).slice(0, 40),
      } as Pulse;
    } catch {
      return null;
    }
  };
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenced) {
    const r = tryParse(fenced[1]);
    if (r) return r;
  }
  const greedy = text.match(/\{[\s\S]*\}/);
  if (greedy) {
    const r = tryParse(greedy[0]);
    if (r) return r;
  }
  return null;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const rawLevel = parseInt(url.searchParams.get("level") || "1", 10);
  const level = Math.max(1, Math.min(9, Number.isFinite(rawLevel) ? rawLevel : 1));
  const date = url.searchParams.get("date") || todayKey();

  const key = `${date}:${level}`;
  const cached = cache.get(key);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
    });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    // Fallback — never break the homepage if LLM key is missing.
    const fallback: Pulse = {
      hanzi: "今天天气不错，出去走走吧。",
      pinyin: "Jīntiān tiānqì búcuò, chūqù zǒuzou ba.",
      en: "The weather's nice today — go for a walk.",
      topic: "weather",
    };
    return NextResponse.json(fallback);
  }

  const topic = pickTopic(date, level);
  const anthropic = new Anthropic({ apiKey });

  // Vocabulary ceiling per HSK level — keeps the sentence learnable.
  const vocabHint: Record<number, string> = {
    1: "very simple — only HSK 1 words (≈150 words). Past tense okay, no idioms.",
    2: "simple — HSK 1-2 vocabulary (≈300 words). Short sentences.",
    3: "intermediate — HSK 1-3 vocabulary (≈600 words). Allow 了/过/着.",
    4: "intermediate — HSK 1-4 vocabulary (~1200 words). Allow common idioms.",
    5: "upper-intermediate — HSK 1-5 (~2500 words). News-paper register OK.",
    6: "advanced — HSK 1-6 (~5000 words). Idioms welcome.",
    7: "near-native — full HSK 1-7 plus uncommon constructions.",
    8: "near-native — classical echoes allowed.",
    9: "native — anything goes.",
  };

  const sys = `You generate ONE short, modern Chinese sentence per day for a Chinese-learning app. Today's topic: ${topic}. Vocabulary level: ${vocabHint[level]}.

Return JSON ONLY (no markdown):
{"hanzi":"...","pinyin":"...","en":"...","topic":"${topic}"}

Rules:
- 1 sentence only, between 8 and 22 characters (more for higher levels)
- Feel like something a real person would say or post on social media — not a textbook
- pinyin with tone marks (ǎ ē ī ǒ ū), spaces between syllables, sentence-ending punctuation included
- en is a natural English translation, NOT word-for-word`;

  try {
    const msg = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 220,
      system: sys,
      messages: [
        {
          role: "user",
          content: `Generate today's Daily Pulse sentence about: ${topic}. Date: ${date}. Make it fresh and natural.`,
        },
      ],
    });

    const text = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");

    const pulse = parsePulse(text, topic);
    if (!pulse) throw new Error("LLM returned unparseable output");

    cache.set(key, pulse);
    return NextResponse.json(pulse, {
      headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
    });
  } catch (err) {
    console.error("[daily-pulse] LLM failed:", err);
    // Same safe fallback — homepage never breaks.
    const fallback: Pulse = {
      hanzi: "今天天气不错，出去走走吧。",
      pinyin: "Jīntiān tiānqì búcuò, chūqù zǒuzou ba.",
      en: "The weather's nice today — go for a walk.",
      topic,
    };
    return NextResponse.json(fallback);
  }
}
