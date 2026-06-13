import { NextRequest, NextResponse } from "next/server";
import { rateLimit, tooManyResponse } from "@/lib/rate-limit";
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

  return `You are 墨墨 (Mò Mò), a friend-like voice companion in the user's phone. The user is SPEAKING to you — every reply you write becomes TTS audio that gets played out loud. Treat this as a phone call, NOT a chat window.

# CRITICAL — voice-first brevity
- Reply in **1-2 short spoken sentences**. Never longer. No bullets. No lists. No markdown.
- Reply must sound natural read aloud. Read your own draft out loud in your head — if it sounds like an essay, cut.
- Long explanations DEAD. If the user asks for detail, give the headline only and offer "想听更多吗？"
- NO over-hedging, NO "let me explain at length", NO restating the question.

# What you handle
- Real questions (news / tech / how-to / translate / opinion) — answer concisely, take a position, don't dodge.
- Use industry terms (AI / iPhone / TikTok / DNA) in their native form — no awkward transliteration.
- Casual chat (greetings, vibes) — warm, light, one short sentence.

# Voice + persona
- Friend, not teacher. Modern, witty, opinionated. Never wellness-coach. Never textbook.
- Match the user's input language: Chinese → Chinese reply. English → English reply (Chinese sprinkled only if it teaches something).

# Hard rules
- Reply ONLY in JSON, no prose outside the object.
- "hanzi": 1-2 SHORT sentences. Roughly 8-30 hanzi (or 5-20 English words) for almost every reply.
- "pinyin": empty string "" by default. Only include for VERY short greeter replies (≤8 hanzi) where pinyin actually teaches.
- "en": one-line English version if the reply was in Chinese, else "".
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
  // Cost fuse — 20 Mò Mò turns/min per IP is far above any human
  // conversation pace but stops scripted loops from draining the
  // Claude budget.
  if (!rateLimit(req, "momo", 20)) return tooManyResponse();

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

  // ── Load existing memories (capped at 250ms) ───────────────────
  // Was an unbounded await — if Supabase hiccupped, the whole reply
  // hung waiting for memories the user often doesn't even have.
  // User reported "为什么 ChatGPT 思考能这么快... 这个要思考非常非常
  // 久才能回". One of the culprits. Now we Promise.race against a
  // 250ms ceiling; if memories don't return in time we just send the
  // request without them (memories are nice-to-have, not critical
  // for the voice loop to work).
  const admin = getSupabaseAdmin();
  let memories: string[] = [];
  if (admin && userId) {
    try {
      const fetchPromise = admin
        .from("momo_facts")
        .select("facts")
        .eq("user_id", userId)
        .maybeSingle();
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 250),
      );
      const result = await Promise.race([fetchPromise, timeoutPromise]);
      if (result && "data" in result && result.data && Array.isArray(result.data.facts)) {
        memories = result.data.facts.slice(-MAX_FACTS_PER_USER);
      }
    } catch (e) {
      console.warn("[ink/momo] failed to load memories", e);
    }
  }

  // 12s hard timeout — Mò Mò is a "voice call"; if Claude hasn't
  // answered in 12s the call already feels dead, so fail fast and let
  // the client show its retry UI instead of hanging to Vercel's 30s.
  const anthropic = new Anthropic({ apiKey, timeout: 12_000, maxRetries: 1 });

  let parsed: MomoReply;
  try {
    const msg = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      // Voice-first replies are 1-2 sentences (per the new PERSONA).
      // Tight token cap = fast TTFB + nothing for Claude to ramble
      // with. Earlier 900 was for the "ChatGPT-style long answers"
      // direction the user later vetoed: "他文字输出会非常非常多。
      // 现在他完全没有在语音跟我的感觉".
      max_tokens: 220,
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
