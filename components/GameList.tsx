"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { statForGame } from "@/lib/game-stats";
import {
  RankedDuelCover,
  WordDragonCover,
  ToneSleuthCover,
  IdiomFillCover,
} from "@/components/GameCovers";
import { Hammer } from "lucide-react";
import { recordPlay } from "@/lib/game-plays";
import { hapticTap } from "@/lib/haptic";

/**
 * Gimkit-style game picker. 2×2 grid of compact game tiles — all 4
 * games visible without scrolling. Tapping a tile opens a Confirm
 * modal (game title + description + Play / Cancel) so accidental
 * taps don't drop the user into a game they didn't mean to start.
 *
 * Per user spec: "game cover like gimkit and also the game page
 * need to be one page so no scrolling down and make a confirm
 * button when starting a game".
 */

type GameDef = {
  id: string;
  href: string;
  title: string;
  desc: string;
  cover: React.ReactNode;
  bg: string;
  /** Half-baked features stay visible but get a "Coming Soon"
   *  badge + disabled tap (just toasts a hint). User: "我游戏怎么
   *  少了这么多啊？" — hiding them entirely made the page feel
   *  empty. This way users see what's coming without hitting broken
   *  experiences. */
  comingSoon?: boolean;
};

const GAMES: GameDef[] = [
  // ─── LIVE — all polished, ship-quality. ───────────────────────
  {
    id: "ink-rumble",
    href: "/ink-rumble",
    title: "Ink Rumble",
    desc: "墨斗 · five foes, one brush",
    cover: <InkRumbleCover />,
    bg: "radial-gradient(120% 90% at 70% 25%, color-mix(in oklab, white 18%, var(--breeze-deep)) 0%, var(--breeze-deep) 55%, #0b1230 100%)",
  },
  {
    id: "word-dragon",
    href: "/game/word-dragon",
    title: "Word Dragon",
    desc: "词语接龙 · chain words",
    cover: <WordDragonCover />,
    bg: "radial-gradient(120% 90% at 70% 20%, color-mix(in oklab, white 18%, var(--plum)) 0%, var(--plum) 55%, var(--plum-deep) 100%)",
  },
  {
    id: "tone-sleuth",
    href: "/game/tone-sleuth",
    title: "Tone Sleuth",
    desc: "声调侦探 · spot the lying pinyin",
    cover: <ToneSleuthCover />,
    bg: "radial-gradient(120% 90% at 30% 25%, color-mix(in oklab, white 18%, var(--sky)) 0%, var(--sky) 55%, var(--sky-deep) 100%)",
  },
  {
    id: "idiom-fill",
    href: "/game/idiom-fill",
    title: "Idiom Fill",
    desc: "成语填空 · one character missing",
    cover: <IdiomFillCover />,
    bg: "radial-gradient(120% 90% at 70% 75%, color-mix(in oklab, white 18%, var(--rose)) 0%, var(--rose) 55%, var(--rose-deep) 100%)",
  },
  // ─── COMING SOON — tiles visible, marked, tap-blocked. ────────
  {
    id: "duel",
    href: "/duel",
    title: "Ranked Duel",
    desc: "段位赛 · climb 青铜 → 墨",
    cover: <RankedDuelCover />,
    bg: "radial-gradient(120% 90% at 30% 20%, color-mix(in oklab, white 18%, var(--cinnabar)) 0%, var(--cinnabar) 55%, var(--cinnabar-deep) 100%)",
    comingSoon: true,
  },
  {
    id: "shop",
    href: "/work",
    title: "Shop · 打工",
    desc: "老王的小店 · scenario role-play",
    cover: <ShopCover />,
    bg: "radial-gradient(120% 90% at 30% 75%, color-mix(in oklab, white 18%, var(--jade)) 0%, var(--jade) 55%, var(--jade-deep) 100%)",
    comingSoon: true,
  },
  {
    id: "brain-teaser",
    href: "/game/brain-teaser",
    title: "Brain Teaser",
    desc: "脑筋急转弯 · the answer is rarely obvious",
    cover: <BrainTeaserCover />,
    bg: "radial-gradient(120% 90% at 70% 30%, color-mix(in oklab, white 18%, var(--plum)) 0%, var(--plum) 55%, var(--plum-deep) 100%)",
    comingSoon: true,
  },
  {
    id: "chinese-memes",
    href: "/game/chinese-memes",
    title: "Chinese Memes",
    desc: "中文梗 · YYDS, 内卷, 真香…",
    cover: <ChineseMemesCover />,
    bg: "radial-gradient(120% 90% at 30% 30%, color-mix(in oklab, white 18%, var(--cinnabar)) 0%, var(--cinnabar) 55%, var(--cinnabar-deep) 100%)",
    comingSoon: true,
  },
];

function BrainTeaserCover() {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden">
      {/* Floating ? marks in background */}
      {["?", "？", "?", "？"].map((s, i) => (
        <span
          key={i}
          aria-hidden
          className="absolute font-hanzi leading-none"
          style={{
            fontSize: 22 + i * 4,
            fontWeight: 400,
            color: "rgba(255,255,255,0.18)",
            top: `${15 + i * 18}%`,
            left: `${10 + (i % 2) * 70}%`,
            transform: `rotate(${i % 2 === 0 ? -8 : 8}deg)`,
          }}
        >
          {s}
        </span>
      ))}
      <span
        aria-hidden
        className="font-hanzi text-white leading-none"
        style={{
          fontFamily: "MaShanZheng, var(--font-hanzi-script), serif",
          fontSize: "clamp(80px, 22vw, 130px)",
          fontWeight: 400,
          textShadow: "0 6px 14px rgba(0,0,0,0.35)",
        }}
      >
        脑
      </span>
    </div>
  );
}

function ChineseMemesCover() {
  // Floating slang fragments behind a big 梗 glyph
  const fragments = ["yyds", "内卷", "真香", "emo", "躺平"];
  return (
    <div className="absolute inset-0 overflow-hidden">
      {fragments.map((s, i) => (
        <span
          key={s}
          aria-hidden
          className="absolute leading-none"
          style={{
            fontFamily: "var(--font-hanzi-script), serif",
            fontSize: 12 + i,
            fontWeight: 700,
            color: "rgba(255,255,255,0.22)",
            top: `${12 + i * 16}%`,
            left: `${i % 2 === 0 ? 8 : 60}%`,
            transform: `rotate(${i % 2 === 0 ? -6 : 5}deg)`,
            letterSpacing: "-0.02em",
          }}
        >
          {s}
        </span>
      ))}
      <div className="absolute inset-0 grid place-items-center">
        <span
          aria-hidden
          className="font-hanzi text-white leading-none"
          style={{
            fontFamily: "MaShanZheng, var(--font-hanzi-script), serif",
            fontSize: "clamp(80px, 22vw, 130px)",
            fontWeight: 400,
            textShadow: "0 6px 14px rgba(0,0,0,0.35)",
          }}
        >
          梗
        </span>
      </div>
    </div>
  );
}

// Lightweight cover for the Shop tile — a stylized shop icon over the
// jade gradient. Keeps GameCovers.tsx untouched.
// Ink Rumble cover — five small calligraphic seals arranged in a
// staggered column on the dark indigo backdrop, big 斗 glyph in front.
// Matches the in-game enemy "portrait" style (seal-as-illustration).
function InkRumbleCover() {
  const minors = ["灵", "竹", "兔", "龙", "凤"] as const;
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Background seals — soft, scattered like brush practice */}
      {minors.map((s, i) => (
        <span
          key={s}
          aria-hidden
          className="absolute font-hanzi leading-none"
          style={{
            fontFamily: "MaShanZheng, var(--font-hanzi-script), serif",
            fontSize: 22 + i * 2,
            fontWeight: 400,
            color: "rgba(255,255,255,0.16)",
            top: `${10 + i * 14}%`,
            left: `${8 + (i % 2) * 70}%`,
            transform: `rotate(${i % 2 === 0 ? -6 : 4}deg)`,
          }}
        >
          {s}
        </span>
      ))}
      {/* Foreground glyph */}
      <div className="absolute inset-0 grid place-items-center">
        <span
          aria-hidden
          className="font-hanzi text-white leading-none"
          style={{
            fontFamily: "MaShanZheng, var(--font-hanzi-script), serif",
            fontSize: "clamp(80px, 22vw, 130px)",
            fontWeight: 400,
            textShadow: "0 6px 14px rgba(0,0,0,0.35)",
          }}
        >
          斗
        </span>
      </div>
    </div>
  );
}

function ShopCover() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <span
        aria-hidden
        className="font-hanzi text-white/90 leading-none"
        style={{
          fontFamily: "MaShanZheng, var(--font-hanzi-script), serif",
          fontSize: "clamp(80px, 22vw, 130px)",
          fontWeight: 400,
          textShadow: "0 6px 12px rgba(0,0,0,0.25)",
        }}
      >
        店
      </span>
      <span
        aria-hidden
        className="absolute"
        style={{
          right: 12,
          top: 12,
          width: 36,
          height: 36,
          borderRadius: 999,
          background: "rgba(255,255,255,0.16)",
          display: "grid",
          placeItems: "center",
          color: "white",
        }}
      >
        <Hammer className="w-4 h-4" aria-hidden />
      </span>
    </div>
  );
}

export default function GameList() {
  const router = useRouter();
  const [picked, setPicked] = useState<GameDef | null>(null);
  // Per-tile stat chip: re-reads localStorage every time the page
  // mounts AND whenever any of the relevant stores changes (so a
  // freshly-cleared Rumble level or a new Word Dragon best updates the
  // tile without a hard reload). SSR-safe via the mounted gate.
  const [mounted, setMounted] = useState(false);
  const [statTick, setStatTick] = useState(0);
  useEffect(() => {
    setMounted(true);
    const bump = () => setStatTick((n) => n + 1);
    const events = [
      "ink:rumble-cleared",
      "ink:game-plays",
      "ink:duel",
      "ink:progress",
    ];
    for (const ev of events) window.addEventListener(ev, bump);
    return () => {
      for (const ev of events) window.removeEventListener(ev, bump);
    };
  }, []);

  const confirm = () => {
    if (!picked) return;
    hapticTap();
    recordPlay(picked.id);
    router.push(picked.href);
  };

  return (
    <>
      {/* 2 cols × aspect 4:3 — was 1:1 square. Tiles shorter, so all
          7 games fit on one phone screen without scrolling. User:
          "尽量把所有内容都放在同一个页面". */}
      <div className="grid grid-cols-2 gap-2.5">
        {GAMES.map((g) => {
          // Per-tile "your stat" chip — pulled from the existing
          // progress stores (no new tracking). Hidden until mounted to
          // avoid hydration mismatch, and hidden when the user has
          // never played this game (so the tile stays clean rather
          // than showing "0/5").
          const stat = mounted ? statForGame(g.id) : null;
          // Note: statTick is in deps via the closure — the bump
          // re-renders this component when any source store changes.
          void statTick;
          return (
          <button
            key={g.id}
            type="button"
            disabled={!!g.comingSoon}
            onClick={() => {
              hapticTap();
              if (g.comingSoon) return;
              setPicked(g);
            }}
            className="press relative rounded-2xl overflow-hidden text-left"
            style={{
              aspectRatio: "4 / 3",
              background: g.bg,
              border: "none",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.18), 0 6px 14px -6px rgba(15, 18, 28, 0.4), 0 2px 4px -2px rgba(15, 18, 28, 0.12)",
              cursor: g.comingSoon ? "not-allowed" : "pointer",
            }}
          >
            <div className="absolute inset-0">{g.cover}</div>

            {/* Greyscale wash on Coming-Soon tiles — desaturates the
                cover so the badge stands out as the message. */}
            {g.comingSoon && (
              <div
                aria-hidden
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: "rgba(15,18,28,0.45)",
                  backdropFilter: "saturate(0.5)",
                  WebkitBackdropFilter: "saturate(0.5)",
                }}
              />
            )}

            {/* "Your stat" chip — top-right corner, only if there's a
                stat to show. Glass pill on the cover image so it reads
                against any bg. Skipped on Coming Soon tiles since the
                "Soon" badge takes that slot. */}
            {!g.comingSoon && stat && stat.has && (
              <div
                className="absolute top-2 right-2 inline-flex items-center h-6 px-2 rounded-full text-[10px] font-extrabold tabular-nums tracking-tight text-white"
                style={{
                  background: "rgba(15,18,28,0.55)",
                  backdropFilter: "blur(6px)",
                  WebkitBackdropFilter: "blur(6px)",
                  border: "1px solid rgba(255,255,255,0.18)",
                }}
              >
                {stat.label}
              </div>
            )}

            {/* Coming Soon badge — top-right pill, cinnabar foil so
                users see it's intentional, not broken. */}
            {g.comingSoon && (
              <div
                className="absolute top-2 right-2 inline-flex items-center h-6 px-2.5 rounded-full text-[10px] font-extrabold tracking-[0.18em] uppercase"
                style={{
                  background: "var(--cinnabar)",
                  color: "#fff",
                  boxShadow:
                    "0 2px 0 var(--cinnabar-deep), 0 4px 8px -2px rgba(0,0,0,0.25)",
                }}
              >
                Soon
              </div>
            )}

            <div
              className="absolute bottom-0 left-0 right-0 px-3 pt-8 pb-2"
              style={{
                background:
                  "linear-gradient(0deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%)",
              }}
            >
              <div className="text-white text-sm sm:text-base font-extrabold tracking-tight leading-tight truncate">
                {g.title}
              </div>
            </div>
          </button>
          );
        })}
      </div>

      {picked && (
        <ConfirmModal
          game={picked}
          onPlay={confirm}
          onCancel={() => setPicked(null)}
        />
      )}
    </>
  );
}

function ConfirmModal({
  game,
  onPlay,
  onCancel,
}: {
  game: GameDef;
  onPlay: () => void;
  onCancel: () => void;
}) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Start ${game.title}`}
      onClick={onCancel}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100vw",
        height: "100lvh",
        minHeight: "100dvh",
        zIndex: 9999,
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "rgba(15,18,28,0.72)",
        animation: "fade-in 180ms ease-out",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-surface overflow-hidden pop"
        style={{
          boxShadow: "0 24px 60px -20px rgba(15,18,28,0.55)",
          border: "1px solid var(--border)",
        }}
      >
        {/* Preview cover */}
        <div
          className="relative w-full"
          style={{
            aspectRatio: "16 / 9",
            background: game.bg,
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div className="absolute inset-0">{game.cover}</div>
        </div>

        {/* Title + desc + actions */}
        <div className="p-6 text-center">
          <h3 className="text-2xl font-extrabold tracking-tight mb-6">
            {game.title}
          </h3>
          <div className="space-y-2">
            <button
              type="button"
              onClick={onPlay}
              className="press w-full h-12 rounded-full text-white text-sm font-extrabold tracking-tight"
              style={{
                background: "var(--jade)",
                boxShadow: "0 5px 0 var(--jade-deep)",
              }}
            >
              Play →
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full h-11 rounded-full text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
