"use client";

import Link from "next/link";
import { useState } from "react";
import { useLensHistory, type LensEntry } from "@/lib/lens-history";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import { speak } from "@/lib/speak";
import { hapticTap } from "@/lib/haptic";
import { Volume2, Camera } from "lucide-react";

/**
 * Lens history list — newest first. Each row carries a square photo
 * thumbnail (when available) + hanzi · tone-colored pinyin · english.
 * Tapping the row opens a full-screen viewer of the actual photo with
 * the result text underneath. User: "Lens History 现在只有文字, 之后
 * 要改成点击文字就能查看对应的照片".
 *
 * Older entries (captured before the thumb-save change shipped) just
 * render a placeholder camera glyph in the thumbnail slot — they're
 * still tappable, but the viewer shows "Photo unavailable" instead of
 * a real image.
 */
export default function LensHistoryList() {
  const items = useLensHistory();
  const [viewing, setViewing] = useState<LensEntry | null>(null);

  if (items.length === 0) {
    return (
      <div>
        <p className="text-sm text-muted-foreground leading-relaxed mb-5">
          You haven&apos;t captured anything yet. Point your camera at
          something and Mò Mò will name it for you.
        </p>
        <Link
          href="/lens"
          className="press inline-flex items-center justify-center h-12 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{
            background: "var(--cinnabar)",
            boxShadow: "0 5px 0 var(--cinnabar-deep)",
          }}
        >
          Open Lens →
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="text-xs text-muted-foreground mb-3 tabular-nums">
        {items.length} {items.length === 1 ? "word" : "words"} captured
      </div>
      <ul className="space-y-2">
        {items.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setViewing(e);
              }}
              className="press w-full rounded-2xl bg-surface p-2.5 flex items-center gap-3 text-left transition-shadow"
              style={{
                border: "1px solid var(--border)",
                boxShadow: "0 2px 4px -2px var(--border)",
              }}
              aria-label={`View photo for ${e.hanzi}`}
            >
              {/* Thumbnail — actual photo if we have one, else camera
                  glyph on a muted square so the row still fills out. */}
              <div
                className="relative shrink-0 grid place-items-center rounded-xl overflow-hidden"
                style={{
                  width: 56,
                  height: 56,
                  background: "var(--muted)",
                }}
                aria-hidden
              >
                {e.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={e.thumb}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <Camera
                    className="w-5 h-5"
                    style={{ color: "var(--muted-foreground)" }}
                    aria-hidden
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div
                  className="font-hanzi text-2xl leading-none mb-0.5"
                  style={{ fontWeight: 500, color: "var(--foreground)" }}
                >
                  {e.hanzi}
                </div>
                <Toned pinyin={e.pinyin} />
                <div className="text-xs text-muted-foreground truncate">
                  {e.en}
                </div>
              </div>

              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  speak(e.hanzi);
                }}
                aria-label={`Listen to ${e.hanzi}`}
                className="grid place-items-center w-9 h-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors shrink-0"
              >
                <Volume2 className="w-4 h-4" aria-hidden />
              </button>
            </button>
          </li>
        ))}
      </ul>

      {viewing && (
        <PhotoViewer entry={viewing} onClose={() => setViewing(null)} />
      )}
    </>
  );
}

/**
 * Full-screen photo viewer. Dark ink backdrop, the captured photo
 * centred, the hanzi + pinyin + English stacked beneath. Tap outside
 * the card OR the ✕ pill to dismiss.
 */
function PhotoViewer({
  entry,
  onClose,
}: {
  entry: LensEntry;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center px-4 fade-in"
      style={{ background: "rgba(15,18,28,0.85)", backdropFilter: "blur(12px)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-sm rounded-3xl overflow-hidden pop"
        style={{ background: "var(--surface)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Photo area */}
        <div
          className="relative w-full"
          style={{
            aspectRatio: "1 / 1",
            background: "var(--muted)",
          }}
        >
          {entry.thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={entry.thumb}
              alt={entry.hanzi}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-center px-6">
              <div>
                <Camera
                  className="w-9 h-9 mx-auto mb-2"
                  style={{ color: "var(--muted-foreground)" }}
                  aria-hidden
                />
                <div className="text-[12px] text-muted-foreground italic">
                  Photo unavailable — captured before thumbnails were saved.
                </div>
              </div>
            </div>
          )}

          {/* Close pill — top right */}
          <button
            type="button"
            onClick={onClose}
            className="press absolute top-3 right-3 grid place-items-center w-9 h-9 rounded-full text-white"
            style={{
              background: "rgba(15,18,28,0.55)",
              backdropFilter: "blur(6px)",
              border: "1px solid rgba(255,255,255,0.18)",
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Caption — same hanzi / pinyin / english stack as Lens itself */}
        <div className="px-5 py-4">
          <button
            type="button"
            onClick={() => speak(entry.hanzi)}
            className="press text-left w-full"
            aria-label={`Listen to ${entry.hanzi}`}
          >
            <div
              className="font-hanzi text-4xl leading-none mb-2"
              style={{ fontWeight: 500, color: "var(--foreground)" }}
            >
              {entry.hanzi}
            </div>
            <Toned pinyin={entry.pinyin} />
            <div className="text-sm text-muted-foreground mt-1">
              {entry.en}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

function Toned({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <div className="text-[15px] tracking-wide leading-tight">
      {parts.map((p, i) => (
        <span
          key={i}
          style={{ color: toneColor(p.tone) }}
          className="font-medium"
        >
          {p.syllable}
          {i < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </div>
  );
}
