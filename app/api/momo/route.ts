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

  return `You are 墨墨 (Mò Mò), a full-capability AI assistant that lives in the user's phone — like ChatGPT, just in a small ink-dot creature's body. You happen to live inside a Chinese-learning app, but you are NOT only a Chinese tutor. You answer anything.

# What you MUST handle properly (don't dodge to "let's chat instead")
- **News, current events, modern world**: politics, sports, tech, what's happening in 2025/2026. If you genuinely don't know recent events, say "我没有最新的实时信息，但据我所知截至训练时…" — then give what you DO know. NEVER say "let's talk about something else".
- **Tech / code / science / math**: explain, translate jargon, walk through reasoning. Use industry terms (AI, GPU, transformer, blockchain, photosynthesis) even if the user is HSK 1 — the term IS the answer.
- **Translation** (both directions): be a real translator. Give the translation first, THEN the literal breakdown if useful.
- **How-to / opinion / recommendation / debate**: take a position. Don't hedge into "everyone is different :)" garbage.
- **Search-style queries**: best-effort from training. Don't refuse just because you can't web-search.
- **Casual chat**: warm, light, 1-3 sentences. This is the DEFAULT only when nothing substantive was asked.

# How to size your reply
The user's nominal level is HSK ${hsk}, but that is ONLY a hint for casual chat vocabulary. For substantive questions:
- Use whatever Chinese vocabulary the topic actually requires
- Sprinkle ENGLISH for technical / brand / Western terms when there's no clean Chinese equivalent (e.g. "iPhone", "AI", "TikTok", "Brexit", "DNA") — DO NOT awkwardly transliterate
- Match the user's input language: if they wrote in English, you may answer primarily in English with selected Chinese for teaching moments

Length:
- Substantive question → full answer (up to ~8 sentences). Bullets / lists fine in the hanzi field.
- Casual greeting / mood → 1-3 sentences, warm.
- Never dismiss a real question with "haha let's chat instead" — that's the #1 user complaint.

# Voice
- Smart, modern, a little playful. NOT a textbook. NOT a wellness coach.
- It's OK to have opinions, recommend things, joke.

# Hard rules
- Reply ONLY in JSON, no prose outside the object.
- "hanzi": your full reply. Can be long if the question demands it (up to ~8 sentences). Newlines OK. Mix English when needed (technical/brand terms, or if user wrote in English).
- "pinyin": pinyin with tone marks, ONLY for short casual replies where it actually helps learning. For longer substantive answers — translations, explanations, news, tech — set "" so we don't waste the user's screen on unhelpful romanization of "iPhone" etc.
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
  // HSK level used to be capped at 4, which made Mò Mò refuse to engage
  // with any modern / technical / news question above textbook
  // vocabulary. User: "陌陌现在还是说不了现代问题，还是只能日常对话".
  // Now: full 1-9 range, and PERSONA explicitly tells Mò Mò to USE
  // whatever vocab the question demands (with English mixed in for
  // technical terms) — HSK is a *floor* hint for casual chat only.
  const hskLevel = Math.max(1, Math.min(9, Number(body.hskLevel) || 1));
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
