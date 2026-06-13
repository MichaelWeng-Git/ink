import { NextRequest, NextResponse } from "next/server";
import { rateLimit, tooManyResponse } from "@/lib/rate-limit";
import OpenAI from "openai";
import crypto from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 30;

const VOICE = "alloy" as const; // alloy / shimmer / nova all work for zh-CN
const MODEL = "gpt-4o-mini-tts";
const BUCKET = "tts";

function cacheKey(text: string, voice: string): string {
  return crypto
    .createHash("sha256")
    .update(`${voice}:${text}`)
    .digest("hex")
    .slice(0, 24);
}

export async function POST(req: NextRequest) {
  // 40/min — a lesson can legitimately speak many words back-to-back
  // (autoplay + replays), so this is the loosest fuse. Cache hits are
  // cheap; the cap mostly guards the OpenAI-generate path.
  if (!rateLimit(req, "tts", 40)) return tooManyResponse();

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing OPENAI_API_KEY." },
      { status: 500 },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.text !== "string") {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }

  const text = String(body.text).trim().slice(0, 400);
  if (!text) {
    return NextResponse.json({ error: "Empty text." }, { status: 400 });
  }

  const voice = String(body.voice ?? VOICE);
  const key = cacheKey(text, voice);
  const path = `${voice}/${key}.mp3`;

  const admin = getSupabaseAdmin();

  // 1. Check cache (best-effort — if the "tts" bucket doesn't exist
  // or Supabase is otherwise unhappy, skip caching and just generate.
  // Previous version blew up the whole request on a missing bucket.)
  if (admin) {
    try {
      const { data: existing } = await admin.storage
        .from(BUCKET)
        .list(voice, { search: `${key}.mp3` });
      if (existing && existing.some((f) => f.name === `${key}.mp3`)) {
        const { data } = admin.storage.from(BUCKET).getPublicUrl(path);
        return NextResponse.json({ url: data.publicUrl, cached: true });
      }
    } catch (e) {
      console.warn("[ink/tts] cache check failed (continuing):", e);
    }
  }

  // 2. Generate
  let buf: Buffer;
  try {
    // 15s timeout — TTS for a sentence is normally 1-2s. Past 15s the
    // user's audio moment is gone; error out so lib/speak.ts falls back
    // to the on-device voice instead of hanging.
    const openai = new OpenAI({ apiKey, timeout: 15_000, maxRetries: 1 });
    const speech = await openai.audio.speech.create({
      model: MODEL,
      voice: voice as "alloy",
      input: text,
      // User: "声音感觉不像自然人说的... 中间卡顿很多, 需要等待
      // 很久才会说下一个字". The previous "clear, slow" hint was
      // making the model pause between syllables like a textbook
      // tape. Switched to natural conversational pacing — same warmth,
      // no robotic gaps, no over-articulation.
      instructions:
        "Speak natural conversational Mandarin Chinese like a warm friend talking to you. Smooth, flowing pace — no pauses between characters, no over-articulation. Friendly and lively, not slow or formal.",
    });
    buf = Buffer.from(await speech.arrayBuffer());
  } catch (e) {
    console.error("[ink/tts] OpenAI TTS failed:", e);
    return NextResponse.json(
      {
        error:
          e instanceof Error ? e.message : "TTS generation failed",
      },
      { status: 502 },
    );
  }

  // 3. Cache (best-effort). Supabase upload returns errors in
  // `.error` rather than throwing — we have to check that explicitly,
  // otherwise we hand back a public URL pointing at nothing and the
  // client gets a 400 from Supabase storage.
  if (admin) {
    try {
      const { error: upErr } = await admin.storage
        .from(BUCKET)
        .upload(path, buf, {
          upsert: false,
          contentType: "audio/mpeg",
        });
      if (!upErr) {
        const { data } = admin.storage.from(BUCKET).getPublicUrl(path);
        return NextResponse.json({ url: data.publicUrl, cached: false });
      }
      console.warn("[ink/tts] storage upload error (falling back to inline):", upErr);
    } catch (e) {
      console.warn("[ink/tts] cache upload threw (falling back to inline):", e);
    }
  }

  // 4. Inline fallback (no Supabase or upload failed)
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "content-type": "audio/mpeg",
      "cache-control": "public, max-age=86400",
    },
  });
}
