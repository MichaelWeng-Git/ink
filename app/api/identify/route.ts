import { NextResponse } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";
export const maxDuration = 25;

type IdentifyResult = {
  hanzi: string;
  pinyin: string;
  en: string;
  example: {
    hanzi: string;
    pinyin: string;
    en: string;
  };
};

/**
 * /api/identify — image → Chinese vocab.
 *
 * Client sends FormData with `image` (Blob/File). We forward to
 * OpenAI's GPT-4o-mini with vision, asking for the SINGLE most
 * prominent object/concept in the photo, in Chinese with pinyin +
 * English + a short example sentence at HSK 1-2 level.
 *
 * Used by /lens to power "point your camera at something, see its
 * Chinese name" — true real-world vocab acquisition that other
 * Chinese-learning apps don't offer.
 */
export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing OPENAI_API_KEY." },
      { status: 500 },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }
  const image = form.get("image");
  if (!(image instanceof Blob)) {
    return NextResponse.json(
      { error: "Missing `image` field." },
      { status: 400 },
    );
  }
  // OpenAI's image-input wants a data: URL (or remote URL). Convert
  // the blob to base64 → data URL inline.
  const arr = new Uint8Array(await image.arrayBuffer());
  let binary = "";
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
  const b64 = Buffer.from(binary, "binary").toString("base64");
  const mime = image.type || "image/jpeg";
  const dataUrl = `data:${mime};base64,${b64}`;

  const openai = new OpenAI({ apiKey });
  let parsed: IdentifyResult;
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 220,
      messages: [
        {
          role: "system",
          content: `You identify the MAIN object/scene in a photo and give its Chinese vocabulary. Reply ONLY in strict JSON, no prose.

Shape:
{
  "hanzi": "...",     // 1-3 character word (or short compound up to 5)
  "pinyin": "...",    // with tone marks
  "en": "...",        // 1-2 word English gloss
  "example": {
    "hanzi": "...",   // ONE simple sentence using the word (HSK 1-2 vocab)
    "pinyin": "...",  // with tone marks
    "en": "..."       // natural English gloss
  }
}

Rules:
- Pick the most prominent / teachable concept in the photo.
- If the photo has people, identify a TEACHABLE noun about them (e.g. "学生", "老师", "妈妈") rather than describing their faces.
- Stay simple. Native Chinese kids would know the word.
- If nothing identifiable, return {"hanzi":"","pinyin":"","en":"","example":{"hanzi":"","pinyin":"","en":""}}.`,
        },
        {
          role: "user",
          content: [
            { type: "text", text: "What is this?" },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    });

    const text = completion.choices[0]?.message?.content ?? "";
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON in reply.");
    parsed = JSON.parse(match[0]) as IdentifyResult;
  } catch (e) {
    console.error("[ink/identify] failed:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Vision call failed." },
      { status: 502 },
    );
  }

  if (!parsed.hanzi) {
    return NextResponse.json(
      { error: "Nothing recognizable in that photo." },
      { status: 422 },
    );
  }

  return NextResponse.json({
    hanzi: String(parsed.hanzi).slice(0, 30),
    pinyin: String(parsed.pinyin).slice(0, 60),
    en: String(parsed.en).slice(0, 60),
    example: {
      hanzi: String(parsed.example?.hanzi ?? "").slice(0, 120),
      pinyin: String(parsed.example?.pinyin ?? "").slice(0, 240),
      en: String(parsed.example?.en ?? "").slice(0, 240),
    },
  });
}
