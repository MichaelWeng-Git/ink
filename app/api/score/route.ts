import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getSupabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 30;

type ScoreResult = {
  score: number;
  recognition: number;
  balance: number;
  strokes: number;
  feedback: string;
  is_handwriting: boolean;
};

const SYSTEM = `You are a strict but kind Chinese calligraphy judge.

The user submits a photo of a handwritten Chinese character (or word). Your job is to evaluate it on four dimensions and return STRICT JSON.

Dimensions (each 0-100):
- recognition: how clearly the written character matches the target. 100 = unambiguous match, 0 = wrong character.
- balance: visual balance and proportion. Are the strokes well-spaced? Is the character centered?
- strokes: stroke quality — consistent line weight, clean entries/exits, no shakiness.
- score: your overall score (your own integration of the above; not a simple average).

Also return:
- feedback: ONE encouraging sentence in English, max 18 words. Identify the single biggest improvement.
- is_handwriting: false ONLY if the image is clearly NOT handwriting (a print, a screenshot, an unrelated photo, NSFW content, etc.). If it's a sloppy attempt or the wrong character, that is still handwriting — return true.

Output ONLY a JSON object. No prose, no markdown.`;

export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing ANTHROPIC_API_KEY." },
      { status: 500 },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.submissionId !== "string" || typeof body.imageUrl !== "string" || typeof body.hanzi !== "string") {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }

  const { submissionId, imageUrl, hanzi } = body as {
    submissionId: string;
    imageUrl: string;
    hanzi: string;
  };

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Server is missing Supabase service role." },
      { status: 500 },
    );
  }

  // Fetch the image as bytes so we can pass it as base64 (more reliable
  // than URL-based fetching for private buckets and CORS).
  let mediaType = "image/jpeg";
  let base64 = "";
  try {
    const res = await fetch(imageUrl);
    if (!res.ok) throw new Error(`Image fetch failed: ${res.status}`);
    const ct = res.headers.get("content-type");
    if (ct && /^image\//.test(ct)) mediaType = ct.split(";")[0];
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image too large (max 5MB)." },
        { status: 413 },
      );
    }
    base64 = buf.toString("base64");
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not fetch image." },
      { status: 400 },
    );
  }

  const anthropic = new Anthropic({ apiKey });

  let parsed: ScoreResult;
  try {
    const msg = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 400,
      system: [
        {
          type: "text",
          text: SYSTEM,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
                data: base64,
              },
            },
            {
              type: "text",
              text: `Target character(s): ${hanzi}\n\nReturn the JSON object now.`,
            },
          ],
        },
      ],
    });

    const text = msg.content
      .filter((c): c is Anthropic.TextBlock => c.type === "text")
      .map((c) => c.text)
      .join("\n")
      .trim();

    // Extract first JSON object
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON in response.");
    parsed = JSON.parse(match[0]) as ScoreResult;
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Scoring failed." },
      { status: 502 },
    );
  }

  // Validate / clamp
  const clamp = (n: unknown) => {
    const v = typeof n === "number" ? Math.round(n) : 0;
    return Math.max(0, Math.min(100, v));
  };
  const result = {
    score: clamp(parsed.score),
    recognition: clamp(parsed.recognition),
    balance: clamp(parsed.balance),
    strokes: clamp(parsed.strokes),
    feedback: String(parsed.feedback ?? "").slice(0, 240),
    is_handwriting: parsed.is_handwriting !== false,
  };

  // If not handwriting, flag and don't score publicly
  if (!result.is_handwriting) {
    await admin
      .from("submissions")
      .update({ flagged: true, feedback: "Image rejected (not handwriting)." })
      .eq("id", submissionId);
    return NextResponse.json(
      { error: "Image rejected. Please upload a photo of handwritten characters." },
      { status: 422 },
    );
  }

  const { error: updateErr } = await admin
    .from("submissions")
    .update({
      score: result.score,
      score_recognition: result.recognition,
      score_balance: result.balance,
      score_strokes: result.strokes,
      feedback: result.feedback,
      scored_at: new Date().toISOString(),
    })
    .eq("id", submissionId);

  if (updateErr) {
    return NextResponse.json(
      { error: `DB update failed: ${updateErr.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, ...result });
}
