import { NextResponse } from "next/server";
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
          content: `You are a visual Chinese-learning helper. Look at the photo and pick ONE of two modes:

MODE A — "translate" (use when the photo is DOMINATED by Chinese text)
  Examples: a Chinese sign, menu, screen, book page, packaging label,
  street sign, ad. If you can read Chinese characters that are the
  PRIMARY content, you're in this mode.

MODE B — "object" (use when the photo shows a THING)
  Examples: food, animal, building, body part, landscape, gadget, art.
  No significant Chinese text in frame.

Reply ONLY in strict JSON, no prose.

Shape:
{
  "kind": "translate" | "object",
  "hanzi": "...",     // MODE A: the actual Chinese text in the photo (faithful, no paraphrase). MODE B: 1-3 char word for the object.
  "pinyin": "...",    // pinyin with tone marks for hanzi
  "en": "...",        // MODE A: clean English translation of the text. MODE B: 1-2 word English gloss for the object.
  "example": {
    "hanzi": "...",   // MODE A: if there's MORE text than fits in hanzi, the full passage here; otherwise repeat hanzi. MODE B: ONE simple example sentence using the word (HSK 1-2 vocab).
    "pinyin": "...",  // pinyin with tone marks
    "en": "..."       // natural English gloss / translation
  }
}

Rules for MODE A (translate):
- Be FAITHFUL. Transcribe what's actually printed, don't paraphrase.
- If the sign uses traditional characters, transcribe traditional in hanzi but ALSO give simplified in example.hanzi.
- Translation should sound natural in English (no Chinglish).
- If text is long (e.g. paragraph / full menu), put the most useful HEADER in hanzi+en, and the full text+translation in example.

Rules for MODE B (object):
- Pick the most prominent / teachable concept.
- If people are in frame, pick a teachable NOUN ("学生", "老师", "婴儿") not a face description.
- Stay simple. Native Chinese kids would know it.

If you genuinely can't read anything and there's no clear object, return {"kind":"object","hanzi":"","pinyin":"","en":"","example":{"hanzi":"","pinyin":"","en":""}}.`,
        },
        {
          role: "user",
          content: [
            { type: "text", text: "What's in this photo? Pick translate or object mode." },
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

  // Translate mode tolerates much longer text — sign photos sometimes
  // hold a paragraph. Object mode keeps the tight v1 caps.
  const kind = parsed.kind === "translate" ? "translate" : "object";
  const cap = kind === "translate"
    ? { hanzi: 200, pinyin: 400, en: 400, exHanzi: 800, exPin: 1600, exEn: 1200 }
    : { hanzi: 30,  pinyin: 60,  en: 60,  exHanzi: 120, exPin: 240,  exEn: 240 };

  return NextResponse.json({
    kind,
    hanzi:  String(parsed.hanzi).slice(0, cap.hanzi),
    pinyin: String(parsed.pinyin).slice(0, cap.pinyin),
    en:     String(parsed.en).slice(0, cap.en),
    example: {
      hanzi:  String(parsed.example?.hanzi  ?? "").slice(0, cap.exHanzi),
      pinyin: String(parsed.example?.pinyin ?? "").slice(0, cap.exPin),
      en:     String(parsed.example?.en     ?? "").slice(0, cap.exEn),
    },
  });
}
