"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import { hapticTap, hapticSuccess } from "@/lib/haptic";
import { CHINESE_MEMES, MEME_VIDEOS } from "@/lib/games/chinese-memes-data";

/**
 * Chinese-meme VIDEO FEED — TikTok-style vertical swipe. User idea:
 * "我们可以导入一些视频，让用户刷". Each meme is a full-screen card:
 *
 *   ┌────────────────────────┐
 *   │  [video / placeholder] │  top 55%: animated visual
 *   ├────────────────────────┤
 *   │  YYDS                  │  meme term
 *   │  永远的神               │  meaning
 *   │  forever GOAT           │  English
 *   │  「这部电影 yyds!」     │  example sentence
 *   └────────────────────────┘
 *
 * Scroll-snap on the parent → user swipes/scrolls, one meme per
 * snap. Like Reels / Shorts / TikTok. Learn by binge-scrolling.
 *
 * Videos are wired up via MEME_VIDEOS (lib/games/chinese-memes-data).
 * When a URL is set, the card embeds it (autoplay + muted + loop).
 * When it's empty, a stylised animated big-hanzi placeholder fills
 * the slot — no broken state, the feed still flows.
 */

type Card = {
  id: string;
  term: string;
  meaning: string;
  meaningEn: string;
  example: string;
  exampleEn?: string;
  videoUrl?: string;
};

function buildCards(): Card[] {
  return CHINESE_MEMES.map((q) => {
    const m = q.prompt.match(/「(.+?)」/);
    return {
      id: q.id,
      term: m?.[1] ?? q.prompt,
      meaning: q.choices[q.correctIdx],
      meaningEn: q.promptEn ?? "",
      example: q.explanation,
      exampleEn: q.explanationEn,
      videoUrl: MEME_VIDEOS[q.id],
    };
  });
}

export default function MemeFeed() {
  const cards = useMemo(buildCards, []);
  const [currentIdx, setCurrentIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Observe which card is currently snapped — drives the index display
  // and gives us a hook to autoplay the video that just came into view
  // (and pause the one that scrolled away, so we don't burn bandwidth).
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio > 0.6) {
            const idx = Number((e.target as HTMLElement).dataset.idx);
            if (Number.isFinite(idx)) {
              setCurrentIdx(idx);
              hapticTap();
            }
          }
        }
      },
      { root, threshold: [0.6] },
    );
    itemRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [cards.length]);

  return (
    <div
      className="fixed inset-0 bg-foreground"
      style={{ overscrollBehavior: "contain" }}
    >
      {/* Floating header — Back + progress */}
      <div
        className="absolute top-0 left-0 right-0 z-20 px-4 pointer-events-none"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 12px)" }}
      >
        <div className="flex items-center justify-between gap-3 pointer-events-auto">
          <BackButton fallbackHref="/game" label="Back" variant="pill" />
          <div
            className="px-3 h-9 rounded-full flex items-center text-[11px] font-extrabold tabular-nums text-white"
            style={{ background: "rgba(15,18,28,0.55)", backdropFilter: "blur(8px)" }}
          >
            {currentIdx + 1} / {cards.length}
          </div>
        </div>
      </div>

      {/* Vertical scroll-snap feed */}
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-scroll"
        style={{
          scrollSnapType: "y mandatory",
          scrollBehavior: "smooth",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {cards.map((card, i) => (
          <div
            key={card.id}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            data-idx={i}
            className="relative w-full"
            style={{
              height: "100dvh",
              scrollSnapAlign: "start",
              scrollSnapStop: "always",
            }}
          >
            <MemeSlide card={card} isActive={i === currentIdx} isLast={i === cards.length - 1} />
          </div>
        ))}
      </div>
    </div>
  );
}

function MemeSlide({
  card,
  isActive,
  isLast,
}: {
  card: Card;
  isActive: boolean;
  isLast: boolean;
}) {
  return (
    <div className="absolute inset-0 flex flex-col">
      {/* Top half — video or big-hanzi placeholder */}
      <div
        className="relative w-full overflow-hidden"
        style={{ height: "58%", background: "color-mix(in srgb, var(--foreground) 90%, white 10%)" }}
      >
        {card.videoUrl ? (
          <VideoPlayer url={card.videoUrl} isActive={isActive} />
        ) : (
          <PlaceholderVisual term={card.term} />
        )}
        {/* Soft gradient at the bottom edge so text underneath has
            a clean handoff. */}
        <div
          aria-hidden
          className="absolute bottom-0 left-0 right-0"
          style={{
            height: 80,
            background:
              "linear-gradient(0deg, var(--foreground) 0%, transparent 100%)",
          }}
        />
      </div>

      {/* Bottom half — meaning + example */}
      <div
        className="relative flex-1 px-5 pt-4 pb-8 text-white"
        style={{
          background: "var(--foreground)",
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 24px)",
        }}
      >
        <div
          className="text-[10px] uppercase tracking-[0.32em] font-extrabold mb-1"
          style={{ color: "rgba(255,182,108,0.85)" }}
        >
          梗 · slang
        </div>
        <div
          className="font-hanzi mb-2"
          style={{
            fontSize: card.term.length <= 4 ? 40 : card.term.length <= 8 ? 30 : 22,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
          }}
        >
          {card.term}
        </div>

        <div
          className="font-hanzi text-xl leading-snug mb-1"
          style={{ fontWeight: 600, color: "rgba(255,255,255,0.95)" }}
        >
          {card.meaning}
        </div>
        {card.meaningEn && (
          <div
            className="text-[12px] italic leading-snug mb-3"
            style={{ color: "rgba(255,255,255,0.55)" }}
          >
            {card.meaningEn}
          </div>
        )}

        <div
          className="rounded-xl px-3 py-2.5 text-[13px] leading-relaxed mb-1"
          style={{
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          {card.example}
        </div>
        {card.exampleEn && (
          <div
            className="text-[11px] italic leading-relaxed mt-1.5"
            style={{ color: "rgba(255,255,255,0.5)" }}
          >
            {card.exampleEn}
          </div>
        )}

        {/* Swipe hint */}
        {!isLast && (
          <div className="absolute bottom-4 left-0 right-0 text-center pointer-events-none">
            <div
              className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.32em] font-extrabold"
              style={{ color: "rgba(255,255,255,0.4)" }}
            >
              ↑ swipe up · 向上滑
            </div>
          </div>
        )}
        {isLast && (
          <div className="absolute bottom-6 left-0 right-0 text-center">
            <Link
              href="/game"
              onClick={hapticSuccess}
              className="inline-flex items-center justify-center h-11 px-6 rounded-full text-white text-sm font-extrabold tracking-tight"
              style={{
                background: "var(--cinnabar)",
                boxShadow: "0 4px 0 var(--cinnabar-deep)",
              }}
            >
              All done ✓
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

/** Embed a video. YouTube URLs → iframe with autoplay+muted+loop.
 *  Direct .mp4 / .webm → native <video>. Other URLs → assumed image
 *  (GIF). Only the active slide actually plays — saves bandwidth. */
function VideoPlayer({ url, isActive }: { url: string; isActive: boolean }) {
  const isYouTube = /youtube\.com\/embed\//.test(url) || /youtu\.be\//.test(url);
  const isVideoFile = /\.(mp4|webm|mov)(\?.*)?$/i.test(url);

  if (isYouTube) {
    // Normalize watch / short URLs to embed form
    const id = url.match(/(?:embed\/|youtu\.be\/|v=)([\w-]{6,})/)?.[1];
    const src = id
      ? `https://www.youtube.com/embed/${id}?autoplay=${isActive ? 1 : 0}&mute=1&loop=1&playlist=${id}&controls=0&modestbranding=1&playsinline=1`
      : url;
    return (
      <iframe
        src={src}
        className="absolute inset-0 w-full h-full"
        allow="autoplay; encrypted-media; picture-in-picture"
        title="meme clip"
        style={{ border: 0 }}
      />
    );
  }
  if (isVideoFile) {
    return (
      <video
        src={url}
        autoPlay={isActive}
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      />
    );
  }
  // Assume image / GIF
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={url}
      alt=""
      className="absolute inset-0 w-full h-full object-cover"
    />
  );
}

/** When no video is wired up, show a big animated hanzi visual.
 *  Cycles through soft warm gradients so each slide still feels
 *  distinct. Bare-minimum filler so the feed never reads as broken. */
function PlaceholderVisual({ term }: { term: string }) {
  // Deterministic gradient per term so it's stable across renders
  const hue = (term.charCodeAt(0) * 13) % 360;
  return (
    <div
      className="absolute inset-0 grid place-items-center overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 40%, hsl(${hue}, 70%, 32%) 0%, hsl(${hue}, 60%, 18%) 70%, var(--foreground) 100%)`,
      }}
    >
      {/* Drifting decorative blobs */}
      <span
        aria-hidden
        className="absolute"
        style={{
          width: 240,
          height: 240,
          borderRadius: 999,
          background: `radial-gradient(circle, hsl(${(hue + 40) % 360}, 70%, 55%) 0%, transparent 70%)`,
          opacity: 0.4,
          top: "10%",
          left: "-10%",
          animation: "meme-drift 9s ease-in-out infinite",
        }}
      />
      <span
        aria-hidden
        className="absolute"
        style={{
          width: 200,
          height: 200,
          borderRadius: 999,
          background: `radial-gradient(circle, hsl(${(hue + 280) % 360}, 70%, 55%) 0%, transparent 70%)`,
          opacity: 0.35,
          bottom: "5%",
          right: "-5%",
          animation: "meme-drift 11s ease-in-out infinite reverse",
        }}
      />
      <div
        className="relative text-white text-center px-6"
        style={{
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontWeight: 600,
          fontSize: term.length <= 4 ? 96 : term.length <= 8 ? 72 : 52,
          letterSpacing: "-0.04em",
          lineHeight: 1.05,
          textShadow: "0 8px 24px rgba(0,0,0,0.4)",
        }}
      >
        {term}
      </div>
      <style jsx>{`
        @keyframes meme-drift {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50%      { transform: translate(10%, -8%) scale(1.08); }
        }
      `}</style>
    </div>
  );
}
