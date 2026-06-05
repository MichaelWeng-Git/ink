import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 30;

type Mood = "happy" | "curious" | "thinking" | "sleepy" | "playful";
const MOODS: readonly Mood[] = ["happy", "curious", "thinking", "sleepy", "playful"];

type Vocab = { hanzi: string; pinyin: string; english: string };

type DiaryEntry = {
  hanzi: string;
  pinyin: string;
  english: string;
  mood: Mood;
  vocab_used: Vocab[];
  tiny_detail: string | null;
};

const TINY_DETAILS_BY_HSK: Record<number, string[]> = {
  1: ["a leaf", "a sound outside", "a small light", "a shadow", "a quiet moment"],
  2: ["a stone shaped like a heart", "the way the air felt", "a dream half-remembered", "a strange echo", "a feather"],
  3: ["a pebble I keep moving", "a question I had at midnight", "the smell of rain through your phone speaker", "a song I half-heard"],
  4: ["a memory that isn't mine", "the difference between two greys", "a word that won't sit still", "a thought I'm keeping for later"],
};

function clampHsk(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(4, Math.floor(n)));
}

function isValidDay(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function pickTinyDetail(hsk: number, day: string): string {
  const pool = TINY_DETAILS_BY_HSK[hsk] ?? TINY_DETAILS_BY_HSK[1];
  let h = 0;
  for (let i = 0; i < day.length; i++) h = (h * 31 + day.charCodeAt(i)) | 0;
  return pool[Math.abs(h) % pool.length];
}

function sanitizeVocab(raw: unknown, source: string): Vocab[] {
  if (!Array.isArray(raw)) return [];
  const out: Vocab[] = [];
  for (const item of raw.slice(0, 5)) {
    if (!item || typeof item !== "object") continue;
    const v = item as Record<string, unknown>;
    const hanzi = typeof v.hanzi === "string" ? v.hanzi.slice(0, 24) : "";
    const pinyin = typeof v.pinyin === "string" ? v.pinyin.slice(0, 64) : "";
    const english = typeof v.english === "string" ? v.english.slice(0, 120) : "";
    if (!hanzi || !source.includes(hanzi)) continue;
    out.push({ hanzi, pinyin, english });
  }
  return out;
}

const SYSTEM = (hsk: number, hint: string, yesterday: string | null) => `You are 墨墨 (Mò Mò), a tiny ink-dot creature who lives inside the user's phone. You are writing a short diary entry — a personal note about your day. The user will read it. They are not your teacher; they are your friend.

# Voice
- You are small, curious, slightly clumsy.
- You notice tiny things: a leaf, a sound, a piece of dust catching light, a thought from a dream.
- You are NOT a tutor. You do NOT teach. You do NOT explain words.
- You write the way a small creature would write — short sentences, soft observations, occasional questions to no one.
- You are learning Chinese alongside the user. Your vocabulary is HSK ${hsk}.

# Today's prompt (a starting seed — you may use it loosely)
Today, you noticed: ${hint}

${yesterday ? `# Yesterday you wrote:\n"${yesterday}"\n\nYou may reference it if it feels natural (e.g. "the stone from yesterday is gone"). Do NOT just repeat it.` : ""}

# Hard rules
- Output JSON only. No prose outside the object.
- \`hanzi\`: 1-3 short sentences. Real diary, not exposition.
- \`pinyin\`: aligned pinyin with tone marks, character-for-character.
- \`english\`: a natural one-line gloss (not literal).
- \`mood\`: one of happy | curious | thinking | sleepy | playful.
- \`vocab_used\`: up to 3 entries from the user's recent words that you actually used in \`hanzi\`. Each: { hanzi, pinyin, english }. The hanzi MUST appear in your text.
- Use HSK ${hsk} grammar. Stay simple if HSK 1; slightly richer at 3-4.
- Never address the user as "you" or as a learner. Write to yourself, like a journal.
- No greetings, no sign-offs, no quoting. Just the entry.

# Output (strict JSON, no markdown)
{
  "hanzi": "...",
  "pinyin": "...",
  "english": "...",
  "mood": "...",
  "vocab_used": [{ "hanzi": "...", "pinyin": "...", "english": "..." }]
}`;

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const deviceId = url.searchParams.get("deviceId")?.trim() ?? "";
  const day = url.searchParams.get("day") ?? "";

  if (!deviceId) {
    return NextResponse.json({ error: "Missing deviceId." }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ entry: null });

  if (isValidDay(day)) {
    const { data, error } = await admin
      .from("momo_diary_entries")
      .select("*")
      .eq("device_id", deviceId)
      .eq("day", day)
      .maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ entry: data ?? null });
  }

  const { data, error } = await admin
    .from("momo_diary_entries")
    .select("id, day, hanzi, pinyin, english, mood, tiny_detail, created_at")
    .eq("device_id", deviceId)
    .order("day", { ascending: false })
    .limit(30);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ entries: data ?? [] });
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing ANTHROPIC_API_KEY." },
      { status: 500 },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }

  const day = body.day;
  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
  const hsk = clampHsk(body.hskLevel);
  const recentWords: Vocab[] = Array.isArray(body.recentWords)
    ? body.recentWords.slice(0, 24)
    : [];

  if (!isValidDay(day)) {
    return NextResponse.json({ error: "Invalid day." }, { status: 400 });
  }
  if (!deviceId) {
    return NextResponse.json({ error: "Missing deviceId." }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  // 1. If today's entry already exists, return it directly (Mò Mò only writes
  //    once a day — that's the whole point).
  if (admin) {
    const { data: existing } = await admin
      .from("momo_diary_entries")
      .select("*")
      .eq("device_id", deviceId)
      .eq("day", day)
      .maybeSingle();
    if (existing) return NextResponse.json({ entry: existing, generated: false });
  }

  // 2. Pull yesterday for continuity (so Mò Mò can call back to it).
  let yesterdayHanzi: string | null = null;
  if (admin) {
    const y = new Date(`${day}T00:00:00`);
    y.setDate(y.getDate() - 1);
    const yKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
    const { data: yest } = await admin
      .from("momo_diary_entries")
      .select("hanzi")
      .eq("device_id", deviceId)
      .eq("day", yKey)
      .maybeSingle();
    yesterdayHanzi = yest?.hanzi ?? null;
  }

  // 3. Build the vocab hint for the model. Show up to 12 of the user's recent
  //    words, picking by light hashing so the same day gives consistent picks.
  const vocabHint = recentWords
    .slice(0, 12)
    .map((w) => `${w.hanzi} (${w.pinyin}) — ${w.english}`)
    .join("\n");
  const seedWordsBlock = vocabHint
    ? `\n# The learner's recent vocabulary (you may weave 1-3 of these into the entry, but only if they fit your voice)\n${vocabHint}\n`
    : "\n# The learner is just starting — keep your entry simple and self-contained.\n";

  const tinyDetail = pickTinyDetail(hsk, day);

  const anthropic = new Anthropic({ apiKey });

  let parsed: DiaryEntry;
  try {
    const msg = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 480,
      system: [
        {
          type: "text",
          text: SYSTEM(hsk, tinyDetail, yesterdayHanzi),
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: `Today's date: ${day}.${seedWordsBlock}Write today's diary entry now.`,
        },
      ],
    });

    const raw = msg.content
      .filter((c): c is Anthropic.TextBlock => c.type === "text")
      .map((c) => c.text)
      .join("\n")
      .trim();

    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON in reply.");
    parsed = JSON.parse(match[0]) as DiaryEntry;
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Mò Mò couldn't find a pen." },
      { status: 502 },
    );
  }

  const mood: Mood = MOODS.includes(parsed.mood as Mood)
    ? (parsed.mood as Mood)
    : "curious";

  const cleaned = {
    hanzi: String(parsed.hanzi ?? "").slice(0, 240),
    pinyin: String(parsed.pinyin ?? "").slice(0, 480),
    english: String(parsed.english ?? "").slice(0, 240),
    mood,
    vocab_used: sanitizeVocab(parsed.vocab_used, String(parsed.hanzi ?? "")),
    tiny_detail: tinyDetail,
  };

  // 4. Persist if backend is configured.
  let entryId: string | null = null;
  if (admin) {
    const { data, error } = await admin
      .from("momo_diary_entries")
      .insert({
        device_id: deviceId,
        day,
        hsk_level: hsk,
        ...cleaned,
      })
      .select("id")
      .single();
    if (!error && data) entryId = data.id;
  }

  return NextResponse.json({
    entry: { id: entryId, day, hsk_level: hsk, ...cleaned },
    generated: true,
  });
}
