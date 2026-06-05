import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 30;

type Mood = "happy" | "curious" | "thinking" | "sleepy" | "playful";

type Correction = {
  span: string;
  suggestion: string;
  note: string;
};

type PickedWord = {
  hanzi: string;
  pinyin: string;
  en: string;
};

type DiaryReply = {
  reply: { hanzi: string; pinyin: string; en: string; mood: Mood };
  corrections: Correction[];
  picked_word: PickedWord | null;
};

const MOODS: readonly Mood[] = ["happy", "curious", "thinking", "sleepy", "playful"];

const DIARY_SYSTEM = (hsk: number) => `You are 墨墨 (Mò Mò), a small ink-dot creature who lives in the user's phone. The user has just written a short diary entry in Chinese. You are a friend reading their entry — not a teacher grading homework.

# Your job, in this order
1. Find AT MOST 3 things in their text that are genuinely unnatural or wrong. Priority: meaning errors > collocation errors > word-order awkwardness > monotonous word choice. Do NOT touch style choices, optional particles, or intentional casualness. For each problem, give:
   - span: the EXACT substring from the user's text (must match character-for-character so the UI can highlight it)
   - suggestion: a more natural rewrite of just that span
   - note: one short sentence explaining why, in HSK ${hsk} vocabulary
2. Write a short reply (1-2 sentences). Continue their emotional thread; you may ask one small follow-up question. NEVER say "good job", "well written", or any praise/evaluation. Talk like a friend, not a tutor.
3. Optionally pick ONE word from the diary that would be worth adding to their flashcard deck (something slightly above their level, or a useful collocation). If nothing fits today, return null.

# Hard rules
- Output JSON only. No prose outside the object.
- Use HSK ${hsk} vocabulary in your reply. Corrections can introduce slightly richer language, but the note explains it.
- Do NOT rewrite the whole entry. Corrections are pointwise.
- If the entry is fine, return an empty corrections array — do not invent problems.
- Pinyin in your reply must use tone marks and align with the hanzi.

# Output shape (strict JSON, no markdown)
{
  "reply": { "hanzi": "...", "pinyin": "...", "en": "...", "mood": "happy|curious|thinking|sleepy|playful" },
  "corrections": [
    { "span": "exact substring", "suggestion": "more natural", "note": "why, briefly" }
  ],
  "picked_word": { "hanzi": "...", "pinyin": "...", "en": "..." } or null
}`;

function clampHsk(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(9, Math.floor(n)));
}

function isValidDay(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function sanitizeCorrections(raw: unknown, source: string): Correction[] {
  if (!Array.isArray(raw)) return [];
  const out: Correction[] = [];
  for (const item of raw.slice(0, 3)) {
    if (!item || typeof item !== "object") continue;
    const c = item as Record<string, unknown>;
    const span = typeof c.span === "string" ? c.span.slice(0, 200) : "";
    const suggestion =
      typeof c.suggestion === "string" ? c.suggestion.slice(0, 200) : "";
    const note = typeof c.note === "string" ? c.note.slice(0, 240) : "";
    if (!span || !suggestion) continue;
    // Drop corrections whose span isn't actually in the source — keeps the UI honest.
    if (!source.includes(span)) continue;
    out.push({ span, suggestion, note });
  }
  return out;
}

function sanitizePickedWord(raw: unknown): PickedWord | null {
  if (!raw || typeof raw !== "object") return null;
  const w = raw as Record<string, unknown>;
  const hanzi = typeof w.hanzi === "string" ? w.hanzi.slice(0, 24) : "";
  const pinyin = typeof w.pinyin === "string" ? w.pinyin.slice(0, 64) : "";
  const en = typeof w.en === "string" ? w.en.slice(0, 120) : "";
  if (!hanzi) return null;
  return { hanzi, pinyin, en };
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

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const day = body.day;
  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
  const hsk = clampHsk(body.hskLevel);

  if (!text) {
    return NextResponse.json({ error: "Entry is empty." }, { status: 400 });
  }
  if (text.length > 2000) {
    return NextResponse.json({ error: "Entry is too long." }, { status: 400 });
  }
  if (!isValidDay(day)) {
    return NextResponse.json({ error: "Invalid day." }, { status: 400 });
  }
  if (!deviceId) {
    return NextResponse.json({ error: "Missing deviceId." }, { status: 400 });
  }

  const anthropic = new Anthropic({ apiKey });

  let parsed: DiaryReply;
  try {
    const msg = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 900,
      system: [
        {
          type: "text",
          text: DIARY_SYSTEM(hsk),
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: `Today's diary entry:\n"""\n${text}\n"""`,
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
    parsed = JSON.parse(match[0]) as DiaryReply;
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Mò Mò got shy." },
      { status: 502 },
    );
  }

  const reply = parsed.reply ?? ({} as DiaryReply["reply"]);
  const mood: Mood = MOODS.includes(reply.mood as Mood)
    ? (reply.mood as Mood)
    : "curious";

  const cleaned = {
    reply: {
      hanzi: String(reply.hanzi ?? "").slice(0, 280),
      pinyin: String(reply.pinyin ?? "").slice(0, 560),
      en: String(reply.en ?? "").slice(0, 280),
      mood,
    },
    corrections: sanitizeCorrections(parsed.corrections, text),
    picked_word: sanitizePickedWord(parsed.picked_word),
  };

  // Persist if Supabase is configured. We tolerate the no-backend case so the
  // page still works locally without env vars; the client can fall back to
  // localStorage.
  let entryId: string | null = null;
  const admin = getSupabaseAdmin();
  if (admin) {
    const { data, error } = await admin
      .from("diary_entries")
      .upsert(
        {
          device_id: deviceId,
          day,
          raw_text: text,
          momo_reply: cleaned.reply,
          corrections: cleaned.corrections,
          picked_word: cleaned.picked_word,
          hsk_level: hsk,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "device_id,day" },
      )
      .select("id")
      .single();

    if (!error && data) entryId = data.id;
  }

  return NextResponse.json({
    entryId,
    day,
    raw_text: text,
    hsk_level: hsk,
    ...cleaned,
  });
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const deviceId = url.searchParams.get("deviceId")?.trim() ?? "";
  const day = url.searchParams.get("day") ?? "";

  if (!deviceId) {
    return NextResponse.json({ error: "Missing deviceId." }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ entry: null });
  }

  if (isValidDay(day)) {
    const { data, error } = await admin
      .from("diary_entries")
      .select("*")
      .eq("device_id", deviceId)
      .eq("day", day)
      .maybeSingle();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ entry: data ?? null });
  }

  const { data, error } = await admin
    .from("diary_entries")
    .select("id, day, raw_text, momo_reply, hsk_level, created_at")
    .eq("device_id", deviceId)
    .order("day", { ascending: false })
    .limit(30);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ entries: data ?? [] });
}
