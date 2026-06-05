"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, RefreshCw } from "lucide-react";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { speak } from "@/lib/speak";
import { hapticTap, hapticSuccess, hapticError } from "@/lib/haptic";
import { recordLens } from "@/lib/lens-history";
import Image from "next/image";

type Result = {
  // "object" → user shot a thing, hanzi is the noun + example sentence
  // "translate" → user shot a Chinese sign / menu, hanzi is the printed
  // text + en is the translation + example may carry the full passage
  kind?: "object" | "translate";
  hanzi: string;
  pinyin: string;
  en: string;
  example: { hanzi: string; pinyin: string; en: string };
};

/**
 * Lens — camera-driven Chinese vocab. Uses the system camera (via
 * <input type="file" capture="environment">) instead of MediaStream
 * because iOS Safari + PWA standalone are notoriously bad about
 * surfacing a clean live camera preview. The file-input route gets
 * the OS-native camera UI for free — much smoother UX.
 *
 * Flow:
 *   1. Tap shutter → OS camera opens
 *   2. User takes photo → blob comes back to us
 *   3. Upload to /api/identify (OpenAI GPT-4o-mini vision)
 *   4. Render result card with audio + retry buttons
 */
type Mode = "word" | "zh2en" | "en2zh";

const MODE_LABEL: Record<Mode, { primary: string; sub: string }> = {
  word:  { primary: "Word",     sub: "object" },
  zh2en: { primary: "中 → EN",  sub: "translate" },
  en2zh: { primary: "EN → 中",  sub: "translate" },
};

export default function LensCamera({ autoOpen = false }: { autoOpen?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Translation direction switcher, Google-Translate style. The user
  // picks BEFORE shooting; the server prompts accordingly. Defaults to
  // "Word" so the existing object-naming flow is preserved.
  const [mode, setMode] = useState<Mode>("word");

  const openCamera = () => {
    hapticTap();
    fileRef.current?.click();
  };

  // Auto-open the OS camera on first mount when invoked from the
  // /lens entry. iOS Safari is finicky about input.click() without a
  // user gesture — but navigating here counts as one, and the click
  // dispatches within the same task, so it usually works. If the OS
  // blocks it, the big "Take a photo" button below is right there.
  useEffect(() => {
    if (!autoOpen) return;
    const id = setTimeout(() => {
      try { fileRef.current?.click(); } catch {}
    }, 60);
    return () => clearTimeout(id);
  }, [autoOpen]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setResult(null);
    setPreview(URL.createObjectURL(file));
    setLoading(true);
    try {
      const form = new FormData();
      form.append("image", file);
      form.append("mode", mode);
      const res = await fetch("/api/identify", { method: "POST", body: form });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as Result;
      hapticSuccess();
      setResult(data);
      // Save to history (localStorage) so it shows up under Profile.
      recordLens({
        hanzi: data.hanzi,
        pinyin: data.pinyin,
        en: data.en,
      });
      // Auto-play the pronunciation
      setTimeout(() => speak(data.hanzi), 200);
    } catch (err) {
      hapticError();
      setError(err instanceof Error ? err.message : "Couldn't identify");
    } finally {
      setLoading(false);
      // Reset input so user can retake the same image type if needed
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const reset = () => {
    setPreview(null);
    setResult(null);
    setError(null);
  };

  return (
    <div>
      {/* Hidden file input — always present, triggered by buttons. */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onFile}
        className="hidden"
      />

      {/* Mode switcher — 3 pill segments at the top, Google-Translate
          style. Tap before (or after) shooting. Stays mounted across
          states so the user can re-process the same photo with a
          different mode by tapping "Another". */}
      <div
        className="flex items-center gap-1 p-1 rounded-full mb-4"
        style={{ background: "var(--muted)" }}
        role="tablist"
        aria-label="Lens mode"
      >
        {(["word", "zh2en", "en2zh"] as Mode[]).map((m) => {
          const active = mode === m;
          return (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                hapticTap();
                setMode(m);
              }}
              className="press flex-1 h-10 rounded-full text-[13px] font-extrabold tracking-tight transition-colors"
              style={{
                background: active ? "var(--surface)" : "transparent",
                color: active ? "var(--foreground)" : "var(--muted-foreground)",
                boxShadow: active ? "0 4px 6px -2px var(--border)" : "none",
              }}
            >
              {MODE_LABEL[m].primary}
            </button>
          );
        })}
      </div>

      {/* IDLE state — big shutter button */}
      {!preview && !loading && !result && (
        <div className="text-center py-10">
          <button
            type="button"
            onClick={openCamera}
            className="press inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full text-white text-base font-extrabold tracking-tight"
            style={{
              background: "var(--cinnabar)",
              boxShadow: "0 5px 0 var(--cinnabar-deep)",
            }}
          >
            <Camera className="w-5 h-5" aria-hidden /> Take a photo
          </button>
          <p className="text-xs text-muted-foreground mt-3">
            Or upload one from your library
          </p>
        </div>
      )}

      {/* LOADING / PREVIEW state */}
      {(preview || loading) && (
        <div className="space-y-4">
          {preview && (
            <div
              className="relative w-full overflow-hidden rounded-3xl"
              style={{
                aspectRatio: "4 / 3",
                border: "1px solid var(--border)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Your photo"
                className="w-full h-full object-cover"
              />
              {loading && (
                <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm grid place-items-center">
                  <div className="bg-surface rounded-full px-4 py-2 flex items-center gap-2 text-sm font-bold">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    Reading…
                  </div>
                </div>
              )}
            </div>
          )}

          {result && (
            <ResultCard result={result} />
          )}

          {error && (
            <div
              className="rounded-2xl p-4 text-sm font-bold text-center"
              style={{
                background: "var(--cinnabar-soft)",
                color: "var(--cinnabar-deep)",
                border: "1px solid var(--cinnabar)",
              }}
            >
              {error}
            </div>
          )}

          {!loading && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={reset}
                className="press h-12 rounded-full bg-background text-sm font-bold"
                style={{ border: "2px solid var(--border)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={openCamera}
                className="press h-12 rounded-full text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
                style={{
                  background: "var(--cinnabar)",
                  boxShadow: "0 5px 0 var(--cinnabar-deep)",
                }}
              >
                <RefreshCw className="w-4 h-4" aria-hidden /> Another
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResultCard({ result }: { result: Result }) {
  const wordTones = splitPinyin(result.pinyin);
  const exTones = splitPinyin(result.example.pinyin);
  const isTranslate = result.kind === "translate";
  return (
    <div
      className="rounded-3xl p-5 bg-surface"
      style={{ border: "1px solid var(--border)" }}
    >
      {/* Translate mode gets a small badge so the user knows the app
          read text rather than identified an object. Object mode is
          the default — no badge. */}
      {isTranslate && (
        <div
          className="inline-flex items-center gap-1.5 mb-3 text-[10px] uppercase tracking-[0.28em] font-extrabold px-2.5 py-1 rounded-full"
          style={{
            background: "color-mix(in oklab, var(--cinnabar) 12%, transparent)",
            color: "var(--cinnabar-deep)",
          }}
        >
          译  ·  Translation
        </div>
      )}
      <button
        type="button"
        onClick={() => speak(result.hanzi)}
        className="press text-left w-full"
        aria-label="Play pronunciation"
      >
        <div
          className="font-hanzi leading-snug mb-2"
          style={{
            // Translate mode often returns 5-20 characters — at 5xl
            // they'd overflow. Step down based on text length.
            fontSize: isTranslate
              ? result.hanzi.length > 30 ? 22
                : result.hanzi.length > 15 ? 28
                : 36
              : 48,
            fontWeight: isTranslate ? 600 : 500,
          }}
        >
          {result.hanzi}
        </div>
        <div className="text-lg mb-1">
          {wordTones.map((p, i) => (
            <span
              key={i}
              style={{ color: toneColor(p.tone) }}
              className="font-medium"
            >
              {p.syllable}
              {i < wordTones.length - 1 ? " " : ""}
            </span>
          ))}
        </div>
        <div className={isTranslate ? "text-base text-foreground/85 leading-snug" : "text-sm text-muted-foreground"}>
          {isTranslate ? `"${result.en}"` : result.en}
        </div>
      </button>

      {result.example.hanzi && result.example.hanzi !== result.hanzi && (
        <div
          className="mt-4 pt-4"
          style={{ borderTop: "1px dashed var(--border)" }}
        >
          <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-muted-foreground mb-2">
            {isTranslate ? "Full text" : "Example"}
          </div>
          <button
            type="button"
            onClick={() => speak(result.example.hanzi)}
            className="press text-left w-full"
            aria-label="Play example"
          >
            <div
              className="font-hanzi leading-snug mb-1.5"
              style={{
                fontSize: isTranslate && result.example.hanzi.length > 60 ? 16 : 20,
                fontWeight: isTranslate ? 500 : 400,
              }}
            >
              {result.example.hanzi}
            </div>
            <div className="text-sm mb-0.5">
              {exTones.map((p, i) => (
                <span
                  key={i}
                  style={{ color: toneColor(p.tone) }}
                  className="font-medium"
                >
                  {p.syllable}
                  {i < exTones.length - 1 ? " " : ""}
                </span>
              ))}
            </div>
            <div className="text-xs text-muted-foreground">
              {result.example.en}
            </div>
          </button>
        </div>
      )}
    </div>
  );
}

// Defensive: keep Image import used so eslint doesn't error if we
// later swap the <img> for next/image.
export const _typeKeepalive: typeof Image | undefined = undefined;
