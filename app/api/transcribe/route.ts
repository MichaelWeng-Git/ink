import { NextRequest, NextResponse } from "next/server";
import { rateLimit, tooManyResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * /api/transcribe — Whisper-1 speech-to-text proxy.
 *
 * The browser's built-in SpeechRecognition is wildly unreliable on
 * iOS Safari (especially PWA standalone mode) — it auto-closes the
 * mic after a fraction of a second of silence, sometimes never opens
 * at all, and transcription quality is poor on Chinese. ChatGPT
 * voice mode doesn't use it; it uploads recorded audio to Whisper.
 * This route does the same.
 *
 * Client sends a FormData with `audio` (Blob: webm / m4a / mp4 /
 * mp3 / wav). We forward to OpenAI Whisper and return { text }.
 *
 * Cost: ~$0.006 per minute. Cheap.
 */
export async function POST(req: NextRequest) {
  // 20 voice clips/min per IP — Whisper bills per audio-minute, and a
  // human can't physically record faster than this.
  if (!rateLimit(req, "transcribe", 20)) return tooManyResponse();

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing OPENAI_API_KEY." },
      { status: 500 },
    );
  }

  let inForm: FormData;
  try {
    inForm = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const audio = inForm.get("audio");
  if (!(audio instanceof Blob)) {
    return NextResponse.json(
      { error: "Missing `audio` blob field." },
      { status: 400 },
    );
  }

  const outForm = new FormData();
  // Whisper accepts: m4a, mp3, mp4, mpeg, mpga, wav, webm.
  // Most browsers record into webm/opus; Safari uses mp4/aac. Send
  // with a generic extension that matches the blob's type when we
  // can, falling back to webm.
  const type = audio.type || "audio/webm";
  const ext = type.includes("mp4")
    ? "mp4"
    : type.includes("mpeg")
      ? "mp3"
      : type.includes("wav")
        ? "wav"
        : "webm";
  const filename = `mic.${ext}`;
  outForm.append("file", audio, filename);
  outForm.append("model", "whisper-1");
  // Hint Chinese — Whisper is multilingual but a language hint sharpens
  // accuracy for our use case. (It will still transcribe English fine.)
  outForm.append("language", "zh");
  // Whisper's `prompt` parameter biases its vocabulary distribution
  // toward words/styles it expects to hear. User: "输入的这个内容,
  // 要和 Typeless 一样准确". Stuffing it with a Mò Mò / HSK-style
  // mini-corpus (greetings + everyday verbs + Mò Mò's name +
  // tone-marked-style register) gives the recogniser real priors —
  // catches "默默" instead of "末末/陌陌", "喜欢" instead of "稀贯",
  // etc. Standard Whisper trick.
  outForm.append(
    "prompt",
    "你好默默。我想学中文。我喜欢喝茶，吃苹果。今天我去学校。谢谢你的帮助。请再说一遍。",
  );
  // Lower temperature → less creative substitution. Default is 0
  // already in OpenAI's API but pinning it stops the SDK from ever
  // sampling an alternate transcription.
  outForm.append("temperature", "0");

  try {
    // 15s abort — Whisper on a short voice clip is normally 1-3s;
    // anything past 15 means OpenAI is wedged and the user's "call"
    // has visibly stalled. Fail fast so the client can retry.
    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: outForm,
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[ink/transcribe] OpenAI error", res.status, errText);
      return NextResponse.json(
        { error: `Whisper API ${res.status}` },
        { status: 502 },
      );
    }
    const data = (await res.json()) as { text?: string };
    return NextResponse.json({ text: (data.text ?? "").trim() });
  } catch (e) {
    console.error("[ink/transcribe] threw", e);
    return NextResponse.json({ error: "Network error" }, { status: 502 });
  }
}
