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
      className="fixed inset-0"
      style={{
        overscrollBehavior: "contain",
        // Deep ink, not pure black — has a touch of warmth so the cinnabar
        // accent reads as "墨" not "midnight UI".
        background: "#0e1018",
      }}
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

      {/* Global keyframes for the feed — declared once on the root so
          every slide can reference memeStampIn / memeBob without each
          component re-injecting its own scoped sheet. */}
      <style jsx global>{`
        @keyframes memeStampIn {
          0%   { opacity: 0; transform: translateY(8px) scale(0.985); filter: blur(2px); }
          100% { opacity: 1; transform: translateY(0)   scale(1);     filter: blur(0); }
        }
        @keyframes memeBob {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-4px); }
        }
      `}</style>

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
  // Layout: ONE full-bleed surface, no horizontal split. Either a video
  // fills the entire screen (TikTok behaviour), or we render the
  // calligraphy stamp. Text overlays the bottom third with a vertical
  // gradient veil so it's readable but doesn't claim its own half. This
  // kills the previous "PowerPoint with a colourful header" look the
  // user called out as 非常丑.
  return (
    <div className="absolute inset-0">
      {card.videoUrl ? (
        <VideoPlayer url={card.videoUrl} isActive={isActive} />
      ) : (
        <CalligraphyStage term={card.term} />
      )}

      {/* Bottom veil — fades from solid ink at the floor to transparent
          at ~55% so the meme stamp on top can breathe. */}
      <div
        aria-hidden
        className="absolute left-0 right-0 bottom-0 pointer-events-none"
        style={{
          height: "55%",
          background:
            "linear-gradient(180deg, transparent 0%, rgba(14,16,24,0.55) 40%, rgba(14,16,24,0.92) 75%, #0e1018 100%)",
        }}
      />

      {/* Caption block */}
      <div
        className="absolute left-0 right-0 bottom-0 px-5 text-white"
        style={{
          paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 28px)",
        }}
      >
        <div className="max-w-md mx-auto">
          {/* Eyebrow — restrained gold so it doesn't fight the stamp */}
          <div
            className="text-[10px] uppercase tracking-[0.42em] font-bold mb-3"
            style={{ color: "rgba(247,196,128,0.72)" }}
          >
            梗  ·  slang
          </div>

          {/* Title — actual pinyin-style serif look, not the big rainbow
              we had before */}
          <div
            className="font-hanzi mb-1"
            style={{
              fontSize: card.term.length <= 3 ? 38 : card.term.length <= 8 ? 28 : 22,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.01em",
              color: "white",
            }}
          >
            {card.term}
          </div>
          {card.meaningEn && (
            <div
              className="text-[11px] italic leading-snug mb-3"
              style={{ color: "rgba(255,255,255,0.5)" }}
            >
              {card.meaningEn}
            </div>
          )}

          {/* Plain-language meaning — no rounded card wrapper, just a
              left-bar quote. Reads as caption, not a quiz card. */}
          <div
            className="font-hanzi text-[15px] leading-relaxed pl-3"
            style={{
              color: "rgba(255,255,255,0.92)",
              borderLeft: "2px solid rgba(247,196,128,0.55)",
              fontWeight: 500,
            }}
          >
            {card.meaning}
          </div>

          {/* Usage / origin — smaller, italic, muted. Hidden if it's the
              same as the meaning, which can happen for shorter entries. */}
          {card.example && card.example !== card.meaning && (
            <div
              className="font-hanzi text-[12.5px] leading-relaxed mt-3 pl-3"
              style={{ color: "rgba(255,255,255,0.65)" }}
            >
              {card.example}
            </div>
          )}

          {/* Footer row — swipe hint OR completion CTA */}
          <div className="mt-5 flex items-center justify-between">
            {!isLast ? (
              <div
                className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.34em] font-bold"
                style={{ color: "rgba(255,255,255,0.35)" }}
              >
                <span
                  aria-hidden
                  style={{
                    display: "inline-block",
                    animation: "memeBob 1.6s ease-in-out infinite",
                  }}
                >
                  ↑
                </span>
                swipe up
              </div>
            ) : (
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
            )}
            {/* Spacer so the swipe-up sits left even without a CTA */}
            <span />
          </div>
        </div>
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

/**
 * No-video state — a calligraphy stage. The term is hand-set in
 * Ma Shan Zheng cursive, centred high on a deep-ink ground, with a
 * cinnabar 闲章 (seal) underneath that says 墨梗 — like a real ink
 * painting where the artist stamps a personal mark.
 *
 * Replaces the previous rainbow-gradient blobs the user called out
 * as "非常丑". This version reads as art, not as filler.
 */
function CalligraphyStage({ term }: { term: string }) {
  return (
    <div
      className="absolute inset-0 grid place-items-center overflow-hidden"
      style={{
        background:
          // Ink wash: subtle radial highlight off-centre top so the
          // composition has air. Pure flat black would feel like a
          // loading state, the wash makes it feel painted.
          "radial-gradient(ellipse at 40% 30%, #1a1d2a 0%, #0e1018 70%)",
      }}
    >
      {/* Paper-grain veil — barely-visible noise so the surface doesn't
          look like a plastic UI panel. */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.08] pointer-events-none"
        style={{
          background:
            "repeating-linear-gradient(45deg, rgba(255,255,255,0.6) 0 1px, transparent 1px 4px)",
          mixBlendMode: "overlay",
        }}
      />

      {/* The stamp itself — the term in cursive, sitting above the upper
          third so the bottom veil + caption have room. */}
      <div
        className="absolute left-0 right-0 text-center px-8"
        style={{
          top: "22%",
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontWeight: 400,
          fontSize: term.length <= 3 ? 132 : term.length <= 5 ? 96 : term.length <= 8 ? 72 : 52,
          letterSpacing: term.length <= 3 ? "-0.02em" : "0.04em",
          lineHeight: 1.0,
          color: "rgba(255,250,240,0.95)",
          // Slight glow so the cursive feels hand-painted, not screen-rendered.
          textShadow: "0 2px 32px rgba(247,196,128,0.18), 0 0 1px rgba(255,255,255,0.08)",
          animation: "memeStampIn 600ms cubic-bezier(.16,.84,.34,1) both",
        }}
      >
        {term}
      </div>

      {/* Cinnabar seal — a tiny square chop under the calligraphy, the
          same way a Chinese painter signs their work. Permanent visual
          identity for the feed, also reinforces the brand colour. */}
      <div
        className="absolute left-1/2 -translate-x-1/2 grid place-items-center"
        style={{
          top: "55%",
          width: 38,
          height: 38,
          background: "var(--cinnabar, #c8362d)",
          color: "white",
          fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
          fontSize: 20,
          fontWeight: 500,
          letterSpacing: 0,
          borderRadius: 3,
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.18), 0 2px 12px rgba(200,54,45,0.3)",
          transform: "translateX(-50%) rotate(-2deg)",
          opacity: 0.92,
        }}
        aria-hidden
      >
        墨
      </div>

      {/* keyframes are declared on the root MemeFeed as global so the
          swipe-up indicator (lives in a sibling component) can use
          memeBob without re-declaring. */}
    </div>
  );
}
