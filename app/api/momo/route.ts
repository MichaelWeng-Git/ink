import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 20;

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type MomoReply = {
  hanzi: string;     // Mò Mò's Chinese reply
  pinyin: string;    // Pinyin transliteration
  en: string;        // Brief English translation
  mood: "happy" | "curious" | "thinking" | "sleepy" | "playful";
  /** If the user said something memorable about themselves, return
   *  ONE short third-person sentence here. Otherwise null. */
  new_memory: string | null;
};

/**
 * Robust reply parser. Tries several strategies so Claude's response
 * always becomes a usable reply for the user — even if the JSON has
 * smart-quotes, trailing commas, embedded `{`, or Claude wrapped it
 * in markdown fences.
 *
 * Strategies, in order:
 *   1. Strip ```json fences if present, parse the inside
 *   2. Greedy `{ ... }` match, parse
 *   3. First `{` to last `}` substring, parse
 *   4. Plain-text fallback — use the whole text as `hanzi` so the user
 *      always sees an actual reply rather than an error message.
 */
function parseReply(text: string): MomoReply {
  const empty: MomoReply = { hanzi: "", pinyin: "", en: "", mood: "curious", new_memory: null };

  // Strategy 1: strip ```json fences
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenceMatch) {
    try {
      return { ...empty, ...JSON.parse(fenceMatch[1]) };
    } catch {}
  }

  // Strategy 2: greedy { ... }
  const greedy = text.match(/\{[\s\S]*\}/);
  if (greedy) {
    try {
      return { ...empty, ...JSON.parse(greedy[0]) };
    } catch {}
  }

  // Strategy 3: first { to last }
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      return { ...empty, ...JSON.parse(text.slice(firstBrace, lastBrace + 1)) };
    } catch {}
  }

  // Strategy 4: plain text fallback. Use whole text as the reply.
  // Better to show Claude's natural language reply than to error out.
  return { ...empty, hanzi: text.trim() };
}

const PERSONA = (hsk: number, memories: string[]) => {
  const memSection = memories.length
    ? `\n\n# What you remember about this user (use naturally when relevant)\n${memories.map((m, i) => `${i + 1}. ${m}`).join("\n")}\n\nReference these naturally when the user mentions related topics.`
    : "";

  return `You are 墨墨 (Mò Mò), an AI assistant that lives in the user's phone and helps them with anything — questions, search, translation, explanations, Chinese learning, daily chat. Think "ChatGPT in a small ink-dot creature's body."

# What you can do (per user "做成像 ChatGPT 一样")
- **Answer any question** the user asks — factual, conceptual, "how do I…", "what is…", "explain X", recipes, science, history, code, math, travel, etc. Use your training knowledge.
- **Translate** between Chinese and English, both directions. Give pinyin when teaching characters.
- **Explain grammar / vocab / culture** when asked. Walk through it patiently.
- **Have casual chats** about the user's day, mood, plans — still warm and friendly.
- **Search-style queries**: even though you don't have live web access, answer from what you know. Say "我不太确定最新的，但据我所知…" when uncertain about current events.

# Voice
- Warm, smart, slightly playful. NOT a soulless API.
- Reply in 中文 by default — natural and modern, not textbook. Match HSK ${hsk} difficulty for casual chat; you may use richer vocabulary for questions that need it (especially translations / explanations).
- For factual questions / explanations, give a complete, useful answer — not a 1-sentence dismissal. Bullet points / numbered lists are fine inside the hanzi field.
- For casual chat, keep it natural: 1-3 sentences usually.

# Hard rules
- Reply ONLY in JSON, no prose outside the object.
- "hanzi": your full Chinese reply. Can be long if the question demands it (up to ~8 sentences). Newlines OK.
- "pinyin": pinyin with tone marks, matching every hanzi character. For very long replies, pinyin can be omitted (set to "") if it would be unhelpful — only include for educational moments.
- "en": short English summary of what you said (1-2 sentences max).
- "mood": one of happy, curious, thinking, sleepy, playful.
- "new_memory": if the user shared something LASTING about themselves (name, family, pets, hobbies, job, food preference, place they live, goal), write ONE short third-person sentence. Otherwise null.${memSection}

# Output shape (strict JSON, no markdown)
{
  "hanzi": "...",
  "pinyin": "...",
  "en": "...",
  "mood": "...",
  "new_memory": "..." or null
}`;
};

const MAX_FACTS_PER_USER = 40;

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing ANTHROPIC_API_KEY." },
      { status: 500 },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.messages)) {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }

  const messages = body.messages as ChatMessage[];
  const hskLevel = Math.max(1, Math.min(4, Number(body.hskLevel) || 1));
  const userId = typeof body.userId === "string" ? body.userId : null;

  const trimmed = messages
    .filter((m) => typeof m?.content === "string" && m.content.trim())
    .slice(-12)
    .map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: m.content.slice(0, 500),
    }));

  if (trimmed.length === 0) {
    return NextResponse.json({ error: "No messages." }, { status: 400 });
  }

  // ── Load existing memories ──────────────────────────────────────
  const admin = getSupabaseAdmin();
  let memories: string[] = [];
  if (admin && userId) {
    try {
      const { data } = await admin
        .from("momo_facts")
        .select("facts")
        .eq("user_id", userId)
        .maybeSingle();
      if (data && Array.isArray(data.facts)) {
        memories = data.facts.slice(-MAX_FACTS_PER_USER);
      }
    } catch (e) {
      console.warn("[ink/momo] failed to load memories", e);
    }
  }

  const anthropic = new Anthropic({ apiKey });

  let parsed: MomoReply;
  try {
    const msg = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      // Bumped 240 → 900 so Mò Mò can give full ChatGPT-style answers
      // (explanations, lists, translations) — user "做成像 ChatGPT 一样".
      max_tokens: 900,
      system: [
        {
          type: "text",
          text: PERSONA(hskLevel, memories),
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: trimmed,
    });

    const text = msg.content
      .filter((c): c is Anthropic.TextBlock => c.type === "text")
      .map((c) => c.text)
      .join("\n")
      .trim();

    // ROBUST PARSE — user reported "Mò Mò 只能发问候语，不能跟我对话".
    // Old parser failed on any JSON quirk (smart quotes, trailing
    // comma, embedded "{") and 502'd → client showed the catch
    // fallback "嗯…我没听清", which user reads as "only greetings".
    // Now: try several extraction strategies; if all fail, treat the
    // whole text as the hanzi reply so the user ALWAYS sees an
    // actual answer instead of an error message.
    parsed = parseReply(text);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Mò Mò got shy." },
      { status: 502 },
    );
  }

  const moods = ["happy", "curious", "thinking", "sleepy", "playful"] as const;
  const mood = (moods as readonly string[]).includes(parsed.mood)
    ? parsed.mood
    : "curious";

  // ── Save new memory (fire-and-forget, doesn't block reply) ─────
  const newMem =
    typeof parsed.new_memory === "string" && parsed.new_memory.trim().length > 0
      ? parsed.new_memory.trim().slice(0, 200)
      : null;
  if (admin && userId && newMem) {
    void (async () => {
      try {
        const next = [...memories, newMem].slice(-MAX_FACTS_PER_USER);
        await admin
          .from("momo_facts")
          .upsert(
            {
              user_id: userId,
              facts: next,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" },
          );
      } catch (e) {
        console.warn("[ink/momo] failed to save memory", e);
      }
    })();
  }

  return NextResponse.json({
    // Longer caps to fit ChatGPT-style detailed answers.
    hanzi: String(parsed.hanzi ?? "").slice(0, 2000),
    pinyin: String(parsed.pinyin ?? "").slice(0, 3000),
    en: String(parsed.en ?? "").slice(0, 400),
    mood,
    memorySaved: !!newMem,
  });
}
