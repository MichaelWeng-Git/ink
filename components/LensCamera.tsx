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
  /** Optional bbox (object mode only) as image-percentages — drives
   *  the "we identified THIS region" corner brackets drawn on top of
   *  the preview after the LLM lands. */
  bbox?: { x: number; y: number; w: number; h: number };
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
  // Translation direction. Defaults to "Word"; the floating switcher
  // on the preview lets the user change it after shooting and re-run
  // the same photo through the API with a different mode.
  const [mode, setMode] = useState<Mode>("word");
  // Cache the original File so a mode switch on the preview can
  // re-POST the same image without making the user shoot again.
  const lastFileRef = useRef<File | null>(null);

  const openCamera = () => {
    hapticTap();
    fileRef.current?.click();
  };

  // Shared upload routine — used by the initial onFile handler AND by
  // the mode switcher when re-processing the existing photo.
  const runIdentify = async (file: File, withMode: Mode) => {
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const form = new FormData();
      form.append("image", file);
      form.append("mode", withMode);
      const res = await fetch("/api/identify", { method: "POST", body: form });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as Result;
      hapticSuccess();
      setResult(data);
      // Save the capture with a small JPEG thumbnail so the history
      // page can show the actual photo (not just text) — user: "之后
      // 要改成点击文字就能查看对应的照片". Keep the thumbnail tiny
      // (~160px wide, q=0.6) so 200 entries don't blow up localStorage.
      const thumb = await makeThumbnail(file, 160, 0.6).catch(() => undefined);
      recordLens({
        hanzi: data.hanzi,
        pinyin: data.pinyin,
        en: data.en,
        thumb,
      });
      setTimeout(() => speak(data.hanzi), 200);
    } catch (err) {
      hapticError();
      setError(err instanceof Error ? err.message : "Couldn't identify");
    } finally {
      setLoading(false);
    }
  };

  // Mode change on the preview → if we still have the original file,
  // re-process it under the new prompt. No camera reopen needed.
  const onModeChange = (next: Mode) => {
    if (next === mode) return;
    hapticTap();
    setMode(next);
    const f = lastFileRef.current;
    if (f) runIdentify(f, next);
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
    lastFileRef.current = file;
    setPreview(URL.createObjectURL(file));
    await runIdentify(file, mode);
    // Reset input so the OS allows reshooting the same image type.
    if (fileRef.current) fileRef.current.value = "";
  };

  const reset = () => {
    setPreview(null);
    setResult(null);
    setError(null);
    lastFileRef.current = null;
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

              {/* Floating mode switcher — Google-Translate style. Sits
                  on top of the preview, top-left. Shows current mode
                  as a pill; tap to reveal the other two options. Picking
                  a new mode immediately re-processes the same photo. */}
              <FloatingModeSwitcher
                mode={mode}
                onChange={onModeChange}
                disabled={loading}
              />

              {/* Animated scan line while we're waiting for the LLM.
                  User: "你能不能圈出识别的物品？... 加一个扫描的特效".
                  Bright cinnabar bar sweeps top→bottom over the photo
                  with a glow halo, repeating every 1.4s. Same dim
                  backdrop + 'Reading…' chip as before so the message
                  is still readable. */}
              {loading && <ScanSweep />}

              {/* Bbox brackets — only after a result lands AND the
                  server gave us a region. Four L-shaped corners pop
                  in with a brief scale animation so the user clearly
                  sees "we identified THIS object". */}
              {!loading && result?.bbox && <BboxBrackets bbox={result.bbox} />}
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

/**
 * Downscale a captured photo to a square-ish thumbnail JPEG dataURL.
 * Used to store a small preview alongside the Lens history entry so
 * the history page can show actual photos (not just text + hanzi).
 *
 * Aim for ~160px wide @ q=0.6 — that's ~8-15 KB per entry; 200
 * entries × 15 KB = ~3 MB, well within localStorage's typical 5-10 MB
 * budget. If anything fails (decode error, OOM), just return undefined
 * and the entry saves without a thumb.
 */
async function makeThumbnail(
  file: File,
  maxWidth: number,
  quality: number,
): Promise<string | undefined> {
  if (typeof window === "undefined") return undefined;
  try {
    const bitmap = await createImageBitmap(file);
    const ratio = bitmap.height / bitmap.width;
    const w = Math.min(maxWidth, bitmap.width);
    const h = Math.round(w * ratio);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    return undefined;
  }
}

// Defensive: keep Image import used so eslint doesn't error if we
// later swap the <img> for next/image.
export const _typeKeepalive: typeof Image | undefined = undefined;

/**
 * Cinnabar sweep that runs while the LLM is reading the photo.
 * Top-to-bottom thin gradient bar with a glow halo, looping forever.
 * Also paints a faint cinnabar tint over the whole image and the
 * existing "Reading…" chip on top so the message still reads.
 */
function ScanSweep() {
  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Tinted dim layer */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(15,18,28,0.18) 0%, rgba(200,54,45,0.10) 100%)",
          backdropFilter: "blur(2px)",
        }}
      />
      {/* The sweeping bar */}
      <div className="lens-scan-bar" aria-hidden />
      {/* Reading… chip */}
      <div className="absolute inset-0 grid place-items-center">
        <div className="bg-surface/95 rounded-full px-4 py-2 flex items-center gap-2 text-sm font-bold shadow">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
          Scanning…
        </div>
      </div>
      <style jsx>{`
        .lens-scan-bar {
          position: absolute;
          left: 0;
          right: 0;
          top: 0;
          height: 18%;
          background: linear-gradient(
            180deg,
            transparent 0%,
            rgba(255, 130, 100, 0.0) 20%,
            rgba(255, 130, 100, 0.55) 45%,
            rgba(255, 255, 255, 0.9) 50%,
            rgba(255, 130, 100, 0.55) 55%,
            rgba(255, 130, 100, 0.0) 80%,
            transparent 100%
          );
          filter: blur(1px);
          animation: lensScanSweep 1.6s ease-in-out infinite;
        }
        @keyframes lensScanSweep {
          0%   { transform: translateY(-20%); opacity: 0.25; }
          15%  { opacity: 1; }
          85%  { opacity: 1; }
          100% { transform: translateY(620%); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/**
 * Four L-shaped corner brackets framing the identified object. bbox
 * coords are image-percentages (origin top-left) so they map cleanly
 * onto the relative-positioned preview wrapper. Each corner pops in
 * with a brief scale animation so the brackets don't just appear flat.
 */
function BboxBrackets({
  bbox,
}: {
  bbox: { x: number; y: number; w: number; h: number };
}) {
  const { x, y, w, h } = bbox;
  const corner = 18; // px length of each L-arm
  const color = "var(--cinnabar)";
  const thick = 3;
  const cornerCommon: React.CSSProperties = {
    position: "absolute",
    width: corner,
    height: corner,
    pointerEvents: "none",
    animation: "lensBboxPop 380ms cubic-bezier(0.2, 1.4, 0.3, 1) both",
  };
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        left:   `${x}%`,
        top:    `${y}%`,
        width:  `${w}%`,
        height: `${h}%`,
      }}
      aria-hidden
    >
      {/* Top-left */}
      <span
        style={{
          ...cornerCommon,
          left: 0,
          top: 0,
          borderTop:  `${thick}px solid ${color}`,
          borderLeft: `${thick}px solid ${color}`,
          borderTopLeftRadius: 4,
        }}
      />
      {/* Top-right */}
      <span
        style={{
          ...cornerCommon,
          right: 0,
          top: 0,
          borderTop:   `${thick}px solid ${color}`,
          borderRight: `${thick}px solid ${color}`,
          borderTopRightRadius: 4,
          animationDelay: "60ms",
        }}
      />
      {/* Bottom-left */}
      <span
        style={{
          ...cornerCommon,
          left: 0,
          bottom: 0,
          borderBottom: `${thick}px solid ${color}`,
          borderLeft:   `${thick}px solid ${color}`,
          borderBottomLeftRadius: 4,
          animationDelay: "120ms",
        }}
      />
      {/* Bottom-right */}
      <span
        style={{
          ...cornerCommon,
          right: 0,
          bottom: 0,
          borderBottom: `${thick}px solid ${color}`,
          borderRight:  `${thick}px solid ${color}`,
          borderBottomRightRadius: 4,
          animationDelay: "180ms",
        }}
      />
      {/* Soft inner glow so the box doesn't read as a hard frame */}
      <span
        style={{
          position: "absolute",
          inset: 0,
          boxShadow: `inset 0 0 0 1px rgba(200,54,45,0.25)`,
          borderRadius: 6,
        }}
      />
      <style jsx>{`
        @keyframes lensBboxPop {
          0%   { opacity: 0; transform: scale(0.6); }
          70%  { opacity: 1; transform: scale(1.08); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

/**
 * Floating language-mode switcher — sits on top of the preview image,
 * Google-Translate style.
 *
 * Collapsed:
 *   ┌──────────────────┐
 *   │  中 → EN    ▾    │   ← current mode + chevron
 *   └──────────────────┘
 *
 * Expanded (after tap):
 *   ┌──────────────────┐
 *   │  Word            │
 *   │  中 → EN     ✓   │   ← selected has a check
 *   │  EN → 中         │
 *   └──────────────────┘
 *
 * Picking a different mode immediately re-runs identify with the new
 * prompt — no need to reshoot. The pill is dark glass / white text so
 * it reads clearly over any photo, and lives at top-left so it doesn't
 * collide with the "Reading…" toast (which centers when loading).
 */
function FloatingModeSwitcher({
  mode,
  onChange,
  disabled,
}: {
  mode: Mode;
  onChange: (m: Mode) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const cur = MODE_LABEL[mode];
  return (
    <div className="absolute top-3 left-3" style={{ zIndex: 6 }}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          hapticTap();
          setOpen((v) => !v);
        }}
        className="press inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-white text-[12px] font-extrabold tracking-tight transition-opacity"
        style={{
          background: "rgba(15,18,28,0.78)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          boxShadow: "0 4px 14px -4px rgba(0,0,0,0.5)",
          border: "1px solid rgba(255,255,255,0.18)",
          opacity: disabled ? 0.6 : 1,
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Lens mode: ${cur.primary}`}
      >
        <span>{cur.primary}</span>
        <span
          aria-hidden
          style={{
            display: "inline-block",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 160ms ease",
            fontSize: 10,
          }}
        >
          ▾
        </span>
      </button>

      {open && (
        <>
          {/* Tap-anywhere-else to close */}
          <div
            className="fixed inset-0"
            style={{ zIndex: 5 }}
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            role="listbox"
            className="absolute left-0 mt-1.5 min-w-[148px] rounded-2xl overflow-hidden fade-in"
            style={{
              top: "100%",
              background: "rgba(15,18,28,0.92)",
              backdropFilter: "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
              border: "1px solid rgba(255,255,255,0.18)",
              boxShadow: "0 12px 28px -8px rgba(0,0,0,0.6)",
              zIndex: 7,
            }}
          >
            {(["word", "zh2en", "en2zh"] as Mode[]).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    setOpen(false);
                    onChange(m);
                  }}
                  className="press w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-white text-[13px] font-bold transition-colors hover:bg-white/8"
                  style={{
                    background: active ? "rgba(255,255,255,0.10)" : "transparent",
                  }}
                >
                  <span>{MODE_LABEL[m].primary}</span>
                  {active && (
                    <span aria-hidden style={{ fontSize: 12 }}>
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
