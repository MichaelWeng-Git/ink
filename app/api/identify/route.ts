import { NextResponse } from "next/server";
import { rateLimit, tooManyResponse } from "@/lib/rate-limit";
import OpenAI from "openai";

export const runtime = "nodejs";
export const maxDuration = 25;

/**
 * Lens now operates in two modes — the model picks which one based on
 * what's actually in the photo:
 *
 *   - "object"    → it's a thing (food / animal / scene). Return the
 *                   Chinese word for it, like before.
 *   - "translate" → the photo is dominated by Chinese text (signs,
 *                   menus, screens, books). Return the original text
 *                   + its English translation. This is the case the
 *                   user just called out — "那个是翻译吗？那个你得
 *                   再搞一下".
 *
 * Same wire shape either way — the UI conditionally renders. `hanzi`
 * is either the object word OR the photographed Chinese; `en` is its
 * English; `example` is either an example sentence (object mode) OR
 * the full passage if longer (translate mode).
 */
type IdentifyResult = {
  kind: "object" | "translate";
  hanzi: string;
  pinyin: string;
  en: string;
  /** Optional bounding box (object mode only) as image-percentages.
   *  Lets the client draw "we identified THIS region" corner brackets
   *  on top of the preview. */
  bbox?: { x: number; y: number; w: number; h: number };
  example: {
    hanzi: string;
    pinyin: string;
    en: string;
  };
};

/**
 * Mode-specific prompts. Picked by the client switcher; each mode
 * yields the SAME JSON shape so the renderer doesn't have to fork.
 */
const SYSTEM_PROMPT: Record<"word" | "zh2en" | "en2zh", string> = {
  word: `You identify the MAIN object/scene in a photo and give its Chinese vocabulary. Reply ONLY in strict JSON.

Shape:
{
  "kind": "object",
  "hanzi": "...",     // 1-3 char word (compounds up to 5 OK)
  "pinyin": "...",    // tone marks
  "en": "...",        // 1-2 word English gloss
  "bbox": { "x": 0-100, "y": 0-100, "w": 0-100, "h": 0-100 },  // % of image; tight bounding box around the identified object. omit if the object fills most of the frame.
  "example": {
    "hanzi": "...",   // ONE simple sentence using the word (HSK 1-2 vocab)
    "pinyin": "...",
    "en": "..."
  }
}

Rules:
- Pick the most prominent / teachable concept.
- If people are in frame, pick a teachable NOUN ("学生", "老师", "婴儿") — not a face description.
- Stay simple. Native Chinese kids would know it.
- bbox: estimate where in the photo the object actually sits (origin top-left, x/y/w/h all percentages). Be GENEROUS — pad ~10% so the box reads as "circling" not "cropping". Skip the field entirely if the object IS the whole frame.
- If nothing identifiable, return {"kind":"object","hanzi":"","pinyin":"","en":"","example":{"hanzi":"","pinyin":"","en":""}}.`,

  zh2en: `You translate Chinese text in photos to English. The photo contains CHINESE writing — signs, menus, screens, books, packaging. Reply ONLY in strict JSON.

Shape:
{
  "kind": "translate",
  "hanzi": "...",     // the actual Chinese text as printed (most useful header line if long)
  "pinyin": "...",    // pinyin with tone marks
  "en": "...",        // natural English translation of \`hanzi\`
  "example": {
    "hanzi": "...",   // if there's MORE text in the photo than fits above, the full passage here; otherwise repeat hanzi
    "pinyin": "...",
    "en": "..."       // full English translation of \`example.hanzi\`
  }
}

Rules:
- Be FAITHFUL: transcribe what's actually printed; do not paraphrase.
- Traditional characters: keep traditional in hanzi, give simplified in example.hanzi.
- Translations should sound natural in English (no Chinglish).
- If there's NO readable Chinese, return {"kind":"translate","hanzi":"","pinyin":"","en":"No Chinese text found.","example":{"hanzi":"","pinyin":"","en":""}}.`,

  en2zh: `You translate English text in photos to Chinese. The photo contains ENGLISH writing — signs, menus, screens, books, packaging. Reply ONLY in strict JSON.

Shape:
{
  "kind": "translate",
  "hanzi": "...",     // the Chinese translation of the English (most useful header line)
  "pinyin": "...",    // pinyin with tone marks for \`hanzi\`
  "en": "...",        // the ORIGINAL English text as printed
  "example": {
    "hanzi": "...",   // Chinese translation of the full / longer text
    "pinyin": "...",  // pinyin for example.hanzi
    "en": "..."       // the ORIGINAL English (full text if longer than en above)
  }
}

Rules:
- Translation should sound natural in Chinese — register matches the source (signs short and direct, prose flowing).
- For menus / signs, use the standard Chinese term, not a literal word-for-word.
- If there's NO readable English, return {"kind":"translate","hanzi":"","pinyin":"","en":"","example":{"hanzi":"","pinyin":"","en":"No English text found."}}.`,
};

const USER_PROMPT: Record<"word" | "zh2en" | "en2zh", string> = {
  word:  "What is this? Give the Chinese word.",
  zh2en: "Read the Chinese in this photo. Translate to English.",
  en2zh: "Read the English in this photo. Translate to Chinese.",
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
  // 10 vision calls/min per IP — each Lens photo is a gpt-4o-mini
  // vision request; humans snap one every few seconds at most.
  if (!rateLimit(req, "identify", 10)) return tooManyResponse();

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
  // Client-picked mode (Google-Translate-style switcher in LensCamera):
  //   - "word"   → identify the prominent object (default; original)
  //   - "zh2en"  → photo has Chinese text, translate to English
  //   - "en2zh"  → photo has English text, translate to Chinese
  // Empty / unknown → "word".
  const rawMode = String(form.get("mode") || "word").toLowerCase();
  const mode: "word" | "zh2en" | "en2zh" =
    rawMode === "zh2en" || rawMode === "en2zh" ? rawMode : "word";
  // OpenAI's image-input wants a data: URL (or remote URL). Convert
  // the blob to base64 → data URL inline.
  const arr = new Uint8Array(await image.arrayBuffer());
  let binary = "";
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
  const b64 = Buffer.from(binary, "binary").toString("base64");
  const mime = image.type || "image/jpeg";
  const dataUrl = `data:${mime};base64,${b64}`;

  // 20s timeout — vision calls run 3-6s normally; past 20 the camera
  // flow has visibly died and the client should get its error UI.
  const openai = new OpenAI({ apiKey, timeout: 20_000, maxRetries: 1 });
  let parsed: IdentifyResult;
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 220,
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT[mode],
        },
        {
          role: "user",
          content: [
            { type: "text", text: USER_PROMPT[mode] },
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
    // Full error stays server-side; the client gets a generic line —
    // SDK error strings can carry request IDs / internals we don't
    // want echoed into the browser.
    console.error("[ink/identify] failed:", e);
    return NextResponse.json(
      { error: "Vision call failed — try another photo." },
      { status: 502 },
    );
  }

  if (!parsed.hanzi) {
    return NextResponse.json(
      { error: "Nothing recognizable in that photo." },
      { status: 422 },
    );
  }

  // Translate mode tolerates much longer text — sign photos sometimes
  // hold a paragraph. Object mode keeps the tight v1 caps.
  const kind = parsed.kind === "translate" ? "translate" : "object";
  const cap = kind === "translate"
    ? { hanzi: 200, pinyin: 400, en: 400, exHanzi: 800, exPin: 1600, exEn: 1200 }
    : { hanzi: 30,  pinyin: 60,  en: 60,  exHanzi: 120, exPin: 240,  exEn: 240 };

  // Optional bbox passthrough (object mode only) — used by the client
  // to draw "we identified THIS region" corner brackets over the
  // preview image. Coerce to numbers + clamp to [0,100] so a wonky
  // LLM response can't push the box off the image.
  let bbox: { x: number; y: number; w: number; h: number } | undefined;
  if (kind === "object" && parsed.bbox && typeof parsed.bbox === "object") {
    const raw = parsed.bbox as { x?: unknown; y?: unknown; w?: unknown; h?: unknown };
    const clamp = (v: unknown) =>
      Math.max(0, Math.min(100, Number(v) || 0));
    const x = clamp(raw.x);
    const y = clamp(raw.y);
    const w = clamp(raw.w);
    const h = clamp(raw.h);
    // Reject obviously bad boxes (entire image, or zero size).
    if (w >= 4 && h >= 4 && (w < 98 || h < 98)) {
      bbox = { x, y, w, h };
    }
  }

  return NextResponse.json({
    kind,
    hanzi:  String(parsed.hanzi).slice(0, cap.hanzi),
    pinyin: String(parsed.pinyin).slice(0, cap.pinyin),
    en:     String(parsed.en).slice(0, cap.en),
    bbox,
    example: {
      hanzi:  String(parsed.example?.hanzi  ?? "").slice(0, cap.exHanzi),
      pinyin: String(parsed.example?.pinyin ?? "").slice(0, cap.exPin),
      en:     String(parsed.example?.en     ?? "").slice(0, cap.exEn),
    },
  });
}
