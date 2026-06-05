"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import BackButton from "@/components/ui/BackButton";
import { useEffect, useMemo, useRef, useState } from "react";
import Sheet from "@/components/ui/Sheet";
import {
  POINTS_PER_SUB,
  SUB_TIER_LABELS,
  TIERS,
  TOP_TIER_IDX,
  applyMatchResult,
  readDuel,
  resetDuel,
  tierLabel,
  type DuelState,
  type Rank,
} from "@/lib/duel-tier";
import { generateOpponent, simulateBotPick, type Bot } from "@/lib/duel-bot";
import {
  MODES,
  drawCards,
  getMode,
  type DuelCard,
  type GameMode,
} from "@/lib/duel-modes";
import {
  generateLeaderboard,
  getSeason,
  type LeaderboardEntry,
} from "@/lib/duel-leaderboard";
import TierBadge from "@/components/TierBadge";
import ConfettiBurst from "@/components/ConfettiBurst";
import { hapticTriumph, hapticError, hapticSuccess } from "@/lib/haptic";
import { soundCorrect, soundWrong, soundComplete, soundCombo } from "@/lib/sound";

type Phase = "lobby" | "match" | "result";

const ROUNDS = 7;
const HAND_SIZE = 5;
const ROUND_TIMER_MS = 5000;
const BOT_MIN_THINK_MS = 1000;
const REVEAL_HOLD_MS = 800;

// ============ Micro UI helpers ============

/** Smooth count-up for score / LP numbers. */
function useCountUp(target: number, durationMs = 600): number {
  const [val, setVal] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    const start = Date.now();
    const id = window.setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(from + (target - from) * eased);
      if (t >= 1) {
        window.clearInterval(id);
        fromRef.current = target;
        setVal(target);
      }
    }, 33);
    return () => window.clearInterval(id);
  }, [target, durationMs]);
  return val;
}

/** "Face-down card" stand-in for hidden characters. */
function HiddenChars({ count, fontSizeRem }: { count: number; fontSizeRem: string }) {
  return (
    <span
      className="inline-flex items-center gap-2 align-middle"
      style={{ fontSize: fontSizeRem }}
      aria-hidden
    >
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="relative inline-grid place-items-center rounded-xl shrink-0 overflow-hidden"
          style={{
            width: "0.9em",
            height: "1.02em",
            backgroundColor: "var(--cinnabar)",
            backgroundImage:
              "repeating-linear-gradient(45deg, rgba(255,255,255,0.18) 0 8px, transparent 8px 16px), linear-gradient(135deg, var(--cinnabar) 0%, var(--cinnabar-deep) 100%)",
            boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.22), 0 6px 12px -4px rgba(0,0,0,0.18)",
            transform: i % 2 === 0 ? "rotate(-2deg)" : "rotate(2deg)",
          }}
        >
          <span
            className="font-hanzi text-white/70 leading-none"
            style={{ fontSize: "0.42em", fontWeight: 600 }}
          >
            ?
          </span>
        </span>
      ))}
    </span>
  );
}

/** Small stat pill used on the Lobby. */
function StatPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone: "jade" | "cinnabar" | "neutral";
}) {
  const toneCls =
    tone === "jade"
      ? "bg-jade-soft/50 text-jade-deep border-jade/20"
      : tone === "cinnabar"
        ? "bg-cinnabar-soft/40 text-cinnabar-deep border-cinnabar/20"
        : "bg-background text-foreground border-border";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold tracking-tight ${toneCls}`}
    >
      <span className="font-hanzi text-[12px]" style={{ fontWeight: 700 }}>
        {label}
      </span>
      <span className="tabular-nums">{value}</span>
    </span>
  );
}

/** Three-dot pulse under an avatar when the side is still deciding. */
function ThinkingDot({ corner = "right" }: { corner?: "left" | "right" }) {
  const pos = corner === "right" ? "-bottom-1 -right-1" : "-bottom-1 -left-1";
  return (
    <span
      className={`absolute ${pos} grid place-items-center w-5 h-5 rounded-full bg-foreground text-background`}
      aria-label="Thinking"
    >
      <span className="flex items-center gap-[2px]" aria-hidden>
        <span className="w-[3px] h-[3px] rounded-full bg-background animate-bounce" style={{ animationDelay: "0ms" }} />
        <span className="w-[3px] h-[3px] rounded-full bg-background animate-bounce" style={{ animationDelay: "120ms" }} />
        <span className="w-[3px] h-[3px] rounded-full bg-background animate-bounce" style={{ animationDelay: "240ms" }} />
      </span>
    </span>
  );
}

export default function DuelRoot() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<DuelState>(() => ({
    rank: { tierIdx: 0, subIdx: 0, points: 0 },
    wins: 0,
    losses: 0,
    bestRank: { tierIdx: 0, subIdx: 0, points: 0 },
    history: [],
  }));
  const [phase, setPhase] = useState<Phase>("lobby");
  const [mode, setMode] = useState<GameMode>("idiom");
  const [bot, setBot] = useState<Bot | null>(null);
  const [cards, setCards] = useState<DuelCard[]>([]);
  const [resultDelta, setResultDelta] = useState(0);
  const [resultScore, setResultScore] = useState<{ me: number; opp: number }>({
    me: 0,
    opp: 0,
  });
  const [prevRank, setPrevRank] = useState<Rank | null>(null);

  useEffect(() => {
    setMounted(true);
    setState(readDuel());
    // Allow ?mode=idiom|word|pinyin to pick the mode before auto-start
    if (typeof window !== "undefined") {
      const m = new URLSearchParams(window.location.search).get("mode");
      if (m === "idiom" || m === "word" || m === "pinyin") setMode(m);
    }
    const refresh = () => setState(readDuel());
    window.addEventListener("ink:duel", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ink:duel", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // Auto-start: skip the lobby — clicking "Ranked Duel" from /game should
  // land the player straight into a match, not into another menu. Re-fires
  // after the result screen's "Back" so it doubles as "play again".
  useEffect(() => {
    if (!mounted || phase !== "lobby" || bot) return;
    const rank = readDuel().rank;
    const opp = generateOpponent(rank);
    setBot(opp);
    setCards(drawCards(mode, ROUNDS, rank.tierIdx));
    setPrevRank(rank);
    setPhase("match");
  }, [mounted, phase, bot, mode]);

  if (!mounted) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-10">
        <div className="rounded-3xl border border-border bg-surface h-[400px]" />
      </div>
    );
  }

  // ─── Match — locked viewport, no scrolling ────────────────────
  if (phase === "match" && bot) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-4 h-[100dvh] flex flex-col fade-in overflow-hidden">
        <MatchView
          bot={bot}
          cards={cards}
          mode={mode}
          myRank={state.rank}
          onDone={(me, opp) => {
            const next = applyMatchResult(bot.rank, bot.name, me, opp);
            setState(next);
            setResultDelta(next.history[0]?.delta ?? 0);
            setResultScore({ me, opp });
            setPhase("result");
          }}
        />
      </div>
    );
  }

  // ─── Lobby — page chrome + intro ──────────────────────────────
  if (phase === "lobby") {
    return (
      <div className="mx-auto max-w-2xl px-6 py-8 sm:py-10">
        <div className="mb-4">
          <BackButton fallbackHref="/game" label="Back" variant="pill" />
        </div>
        <header className="mb-5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Ranked Duel
          </h1>
          <p className="text-sm text-muted-foreground italic mt-1">
            段位赛 · pick a mode and start
          </p>
        </header>
        <Lobby
          state={state}
          mode={mode}
          onModeChange={setMode}
          onPlay={() => {
            const opp = generateOpponent(state.rank);
            setBot(opp);
            setCards(drawCards(mode, ROUNDS, state.rank.tierIdx));
            setPrevRank(state.rank);
            setPhase("match");
          }}
          onReset={() => {
            if (confirm("Reset your duel rank and history?")) {
              resetDuel();
              setState(readDuel());
            }
          }}
        />
      </div>
    );
  }

  // ─── Result ──────────────────────────────────────────────────
  if (phase === "result" && bot) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-10 sm:py-14 fade-up">
        <ResultView
          bot={bot}
          me={resultScore.me}
          opp={resultScore.opp}
          delta={resultDelta}
          myRank={state.rank}
          prevRank={prevRank}
          onPlayAgain={() => {
            // Tear down old state — useEffect auto-starts the next round.
            setBot(null);
            setCards([]);
            setPrevRank(null);
            setPhase("lobby");
          }}
          onExit={() => {
            // User: "玩完一个游戏点击 Back to 后就停在 MoMark 的
            // 页面回不去". Root cause: window.location.href = "/game"
            // was a HARD reload — on iOS PWA standalone it sometimes
            // breaks out of the standalone shell, and on every cold
            // reload the SSR splash (墨 mark) flashes for hundreds of
            // ms before hydration dismisses it. SPA-navigate instead:
            // resets phase + cards in-place, no reload, no splash.
            setBot(null);
            setCards([]);
            setPrevRank(null);
            router.push("/game");
          }}
        />
      </div>
    );
  }

  return null;
}

// ============ Lobby ============

function Lobby({
  state,
  mode,
  onModeChange,
  onPlay,
  onReset,
}: {
  state: DuelState;
  mode: GameMode;
  onModeChange: (m: GameMode) => void;
  onPlay: () => void;
  onReset: () => void;
}) {
  return (
    <div className="fade-up">
      {/* ===== Season banner (kept — specific to /duel, not shown on /game) ===== */}
      <SeasonBanner />

      {/* ===== Mode picker ===== */}
      <section className="mb-6">
        <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-3">
          Pick a mode
        </div>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onModeChange(m.id)}
              className={`rounded-2xl border-2 px-3 py-3.5 text-left transition-all ${
                mode === m.id
                  ? "border-foreground bg-surface shadow-[0_3px_0_var(--border)]"
                  : "border-border bg-background hover:border-foreground/30"
              }`}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className={`grid place-items-center w-7 h-7 rounded-lg font-hanzi text-base ${
                    mode === m.id
                      ? "bg-foreground text-background"
                      : "bg-muted text-muted-foreground"
                  }`}
                  style={{ fontWeight: 700 }}
                >
                  {m.seal}
                </span>
                <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-muted-foreground">
                  {m.en}
                </span>
              </div>
              <div className="text-sm font-extrabold tracking-tight leading-tight truncate">
                {m.zh}
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                {m.blurb}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ===== Start ===== */}
      <div className="text-center mb-10">
        <button
          type="button"
          onClick={onPlay}
          className="inline-flex items-center justify-center h-14 px-12 rounded-full bg-foreground text-background text-base font-bold hover:brightness-110 active:scale-[0.97] transition-all shadow-[0_4px_0_var(--border)]"
        >
          开始 · Start →
        </button>
      </div>

      {/* ===== Leaderboard ===== */}
      <DuelLeaderboardCard myRank={state.rank} />

      {/* ===== Recent matches ===== */}
      {state.history.length > 0 && (
        <RecentMatchesCard history={state.history} />
      )}

      {/* ===== Reset footer ===== */}
      <div className="text-center mt-8">
        <button
          type="button"
          onClick={onReset}
          className="text-[11px] text-muted-foreground/60 hover:text-foreground underline underline-offset-2"
        >
          Reset rank
        </button>
      </div>
    </div>
  );
}

// ============ Lobby subcomponents ============

function SeasonBanner() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return <div className="h-[52px] rounded-2xl bg-surface border border-border mb-4" />;
  }
  const season = getSeason();
  const pct = (season.daysIn / season.lengthDays) * 100;
  return (
    <div className="rounded-2xl bg-foreground text-background px-4 py-3 mb-4 flex items-center gap-4">
      <div className="font-hanzi text-2xl leading-none" style={{ fontWeight: 700 }}>
        季
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-[0.22em] text-background/70 font-bold">
          Season {season.number} · 第 {season.number} 赛季
        </div>
        <div className="text-sm font-extrabold tracking-tight">
          {season.daysLeft} {season.daysLeft === 1 ? "day" : "days"} left ·{" "}
          剩 {season.daysLeft} 天
        </div>
      </div>
      <div className="w-24 sm:w-32 shrink-0">
        <div className="h-1.5 rounded-full bg-background/20 overflow-hidden">
          <div
            className="h-full bg-background transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="text-[10px] text-background/70 mt-0.5 text-right tabular-nums">
          {season.daysIn} / {season.lengthDays}
        </div>
      </div>
    </div>
  );
}

function DuelLeaderboardCard({ myRank }: { myRank: Rank }) {
  const [mounted, setMounted] = useState(false);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  useEffect(() => {
    setMounted(true);
    setEntries(generateLeaderboard(10));
  }, []);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-[420px] mb-8" />;
  }

  return (
    <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6 mb-6">
      <div className="flex items-end justify-between mb-5">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1">
            This week's top 10
          </div>
          <h3 className="text-xl font-extrabold tracking-tight">英雄榜</h3>
        </div>
        <div className="text-[10px] text-muted-foreground uppercase tracking-[0.18em] font-semibold">
          Resets · Monday
        </div>
      </div>

      <ol className="space-y-1.5">
        {entries.map((e) => (
          <li
            key={e.position}
            className={`flex items-center gap-3 rounded-xl px-3 py-2 border ${
              e.position <= 3
                ? "border-foreground/15 bg-background"
                : "border-transparent hover:bg-background"
            } transition-colors`}
          >
            <PositionBadge position={e.position} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-extrabold tracking-tight truncate">
                {e.name}
              </div>
              <div className="text-[10px] text-muted-foreground tabular-nums">
                {e.wins} 胜
              </div>
            </div>
            <TierBadge rank={e.rank} size="sm" showLabel={false} />
          </li>
        ))}
      </ol>
      {entries.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-background/60 px-4 py-8 text-center">
          <div className="font-hanzi text-3xl text-muted-foreground mb-2">空</div>
          <div className="text-sm font-bold mb-1">榜还空着</div>
          <div className="text-xs text-muted-foreground leading-snug max-w-xs mx-auto">
            Real weekly leaderboard ships with multiplayer. Be the first to
            climb when it goes live.
          </div>
        </div>
      )}

      {/* Your standing footer */}
      <div className="mt-4 pt-3 border-t border-border flex items-center gap-3">
        <div className="grid place-items-center w-7 h-7 rounded-xl bg-foreground text-background text-[11px] font-extrabold">
          你
        </div>
        <div className="min-w-0 flex-1 text-sm font-semibold truncate">
          Your current rank
        </div>
        <TierBadge rank={myRank} size="sm" showLabel={false} />
      </div>
    </section>
  );
}

function PositionBadge({ position }: { position: number }) {
  const styles: Record<number, { bg: string; ink: string }> = {
    1: { bg: "linear-gradient(135deg,#ffd84a,#c98a18)", ink: "#3d2a05" },
    2: { bg: "linear-gradient(135deg,#d8d8e2,#8e8c9b)", ink: "#1d1d24" },
    3: { bg: "linear-gradient(135deg,#d99970,#8c5630)", ink: "#fff" },
  };
  const s = styles[position];
  if (s) {
    return (
      <span
        className="grid place-items-center w-7 h-7 rounded-xl text-[11px] font-extrabold tabular-nums shrink-0"
        style={{ background: s.bg, color: s.ink, fontWeight: 800 }}
        aria-label={`Position ${position}`}
      >
        {position}
      </span>
    );
  }
  return (
    <span
      className="grid place-items-center w-7 h-7 rounded-xl bg-muted text-muted-foreground text-[11px] font-bold tabular-nums shrink-0"
      aria-label={`Position ${position}`}
    >
      {position}
    </span>
  );
}

function RecentMatchesCard({
  history,
}: {
  history: DuelState["history"];
}) {
  const recent = history.slice(0, 5);
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6 mb-6">
      <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-3">
        Recent matches
      </div>
      <ol className="space-y-1.5">
        {recent.map((h, i) => (
          <li
            key={i}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 ${
              h.won
                ? "border-jade/20 bg-jade-soft/30"
                : h.myScore === h.oppScore
                  ? "border-border bg-background"
                  : "border-cinnabar/20 bg-cinnabar-soft/20"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="grid place-items-center w-6 h-6 rounded-xl text-[10px] font-extrabold tabular-nums"
                style={{
                  background: h.won
                    ? "var(--jade)"
                    : h.myScore === h.oppScore
                      ? "var(--muted)"
                      : "var(--cinnabar)",
                  color: h.myScore === h.oppScore ? "var(--muted-foreground)" : "#fff",
                }}
                aria-hidden
              >
                {h.won ? "胜" : h.myScore === h.oppScore ? "平" : "负"}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight truncate">
                  {h.oppName}
                </div>
                <div className="text-[10px] text-muted-foreground tabular-nums">
                  {h.myScore} - {h.oppScore}
                </div>
              </div>
            </div>
            <div
              className="text-xs font-extrabold tabular-nums whitespace-nowrap"
              style={{
                color:
                  h.delta > 0
                    ? "var(--jade-deep)"
                    : h.delta < 0
                      ? "var(--cinnabar-deep)"
                      : "var(--muted-foreground)",
              }}
            >
              {h.delta > 0 ? "+" : ""}
              {h.delta} LP
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ============ Match ============

type Side = "me" | "opp" | "draw" | null;
type MyStatus = "waiting" | "correct" | "wrong" | "timeout";
type BotStatus = "thinking" | "correct" | "wrong" | "timeout";

function MatchView({
  bot,
  cards,
  mode,
  myRank,
  onDone,
}: {
  bot: Bot;
  cards: DuelCard[];
  mode: GameMode;
  myRank: Rank;
  onDone: (me: number, opp: number) => void;
}) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState<{ me: number; opp: number }>({ me: 0, opp: 0 });
  const [myPick, setMyPick] = useState<number | null>(null);
  const [myStatus, setMyStatus] = useState<MyStatus>("waiting");
  const [botStatus, setBotStatus] = useState<BotStatus>("thinking");
  const [botPlayedIdx, setBotPlayedIdx] = useState<number | null>(null);
  const [botPlayedChar, setBotPlayedChar] = useState<string | null>(null);
  const [winner, setWinner] = useState<Side>(null);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIMER_MS);
  const [showQuitDialog, setShowQuitDialog] = useState(false);

  const startedAt = useRef(Date.now());
  const finalScoreRef = useRef<{ me: number; opp: number }>({ me: 0, opp: 0 });
  finalScoreRef.current = score;

  const card = cards[roundIdx];
  const meta = getMode(mode);

  // ----- Round init -----
  useEffect(() => {
    setMyPick(null);
    setMyStatus("waiting");
    setBotStatus("thinking");
    setBotPlayedIdx(null);
    setBotPlayedChar(null);
    setWinner(null);
    setTimeLeft(ROUND_TIMER_MS);
    startedAt.current = Date.now();

    const sim = simulateBotPick(bot);
    const thinkMs = Math.max(BOT_MIN_THINK_MS, sim.thinkMs);

    const botTimer = window.setTimeout(() => {
      setBotStatus(sim.correct ? "correct" : "wrong");
    }, thinkMs);

    return () => window.clearTimeout(botTimer);
  }, [roundIdx, bot]);

  // ----- Timer -----
  useEffect(() => {
    if (winner !== null) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        const next = t - 100;
        if (next <= 0) {
          window.clearInterval(id);
          setMyStatus((prev) => (prev === "waiting" ? "timeout" : prev));
          setBotStatus((prev) => (prev === "thinking" ? "timeout" : prev));
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [roundIdx, winner]);

  // ----- Bot's "played card": pick a random slot + the char it shows -----
  useEffect(() => {
    if (botStatus === "thinking") return;
    if (botPlayedIdx !== null) return; // already set for this round
    const slot = Math.floor(Math.random() * 4);
    let ch: string;
    if (botStatus === "correct") {
      ch = card.answer;
    } else if (botStatus === "wrong") {
      const wrongs = card.hand.filter((c) => c !== card.answer);
      ch = wrongs[Math.floor(Math.random() * wrongs.length)] ?? "?";
    } else {
      ch = "—";
    }
    setBotPlayedIdx(slot);
    setBotPlayedChar(ch);
  }, [botStatus, card, botPlayedIdx]);

  // ----- Resolve -----
  useEffect(() => {
    if (winner !== null) return;
    if (myStatus === "correct") {
      setWinner("me");
      setScore((s) => ({ ...s, me: s.me + 1 }));
      return;
    }
    if (botStatus === "correct") {
      setWinner("opp");
      setScore((s) => ({ ...s, opp: s.opp + 1 }));
      return;
    }
    const myDone = myStatus === "wrong" || myStatus === "timeout";
    const botDone = botStatus === "wrong" || botStatus === "timeout";
    if (myDone && botDone) setWinner("draw");
  }, [myStatus, botStatus, winner]);

  // ----- Advance after reveal -----
  useEffect(() => {
    if (winner === null) return;
    const id = window.setTimeout(() => {
      if (roundIdx + 1 >= cards.length) {
        onDone(finalScoreRef.current.me, finalScoreRef.current.opp);
        return;
      }
      setRoundIdx((r) => r + 1);
    }, REVEAL_HOLD_MS);
    return () => window.clearTimeout(id);
  }, [winner, roundIdx, cards.length, onDone]);

  const onChoose = (idx: number) => {
    if (winner !== null) return;
    if (myStatus !== "waiting") return;
    setMyPick(idx);
    setMyStatus(idx === card.answerIdx ? "correct" : "wrong");
  };

  const revealed = winner !== null;
  const timerLow = !revealed && timeLeft < 1500;

  return (
    <div className="flex flex-col h-full gap-2 fade-in">
      {/* Quit row — per user "返回键搞大一点，搞成黄色的". Was a
          tiny ✕; now a cinnabar pill matching every other Back/Quit
          button in the app. Still triggers the confirmation dialog
          since this forfeits the match. */}
      <div className="flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => setShowQuitDialog(true)}
          aria-label="Quit match"
          className="press inline-flex items-center gap-2 h-11 px-5 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{
            background: "var(--cinnabar)",
            boxShadow: "0 4px 0 var(--cinnabar-deep)",
          }}
        >
          ← Quit
        </button>
        <span className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold">
          {meta.zh} · Round {roundIdx + 1} / {cards.length}
        </span>
      </div>

      {showQuitDialog && (
        <QuitDialog
          onCancel={() => setShowQuitDialog(false)}
          onConfirm={() => {
            window.location.href = "/game";
          }}
        />
      )}

      {/* Score bar */}
      <div className="flex items-center gap-3 shrink-0">
        <ScoreSlot
          label="你"
          value={score.me}
          tone={revealed && winner === "me" ? "win" : revealed && winner === "opp" ? "lose" : "idle"}
          avatar="己"
          hue={45}
          rank={myRank}
          status={myStatus}
        />
        <div className="flex-1 text-center">
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold">
            {meta.zh}
          </div>
          <div className="text-base sm:text-lg font-extrabold tabular-nums">
            {roundIdx + 1} / {cards.length}
          </div>
        </div>
        <ScoreSlot
          label={bot.name}
          value={score.opp}
          tone={revealed && winner === "opp" ? "win" : revealed && winner === "me" ? "lose" : "idle"}
          avatar={bot.avatarHanzi}
          hue={bot.avatarHue}
          rank={bot.rank}
          status={botStatus}
          reverse
        />
      </div>

      {/* Opponent's face-down hand — DESKTOP only. On mobile it was
          eating ~90px vertical to show 4 face-down decorative cards;
          on small phones that pushed the player's hand below the fold.
          User: "still need to scroll even there is a lot of space".
          Bot's status is already communicated via the score bar above. */}
      <div className="shrink-0 hidden sm:block">
        <OpponentHand
          playedIdx={botPlayedIdx}
          playedChar={botPlayedChar}
          botStatus={botStatus}
        />
      </div>

      {/* Timer — slimmer (h-1.5) since this is decorative pacing only;
          the round number in the score bar carries the actual progress. */}
      <div
        className={`h-1.5 rounded-full bg-muted overflow-hidden shrink-0 ${
          timerLow ? "ring-2 ring-cinnabar/30" : ""
        }`}
      >
        <div
          className={`h-full transition-all ${timerLow ? "animate-pulse" : ""}`}
          style={{
            width: `${(timeLeft / ROUND_TIMER_MS) * 100}%`,
            background: revealed
              ? winner === "me"
                ? "var(--jade)"
                : winner === "opp"
                  ? "var(--cinnabar)"
                  : "var(--muted-foreground)"
              : timerLow
                ? "var(--cinnabar-deep)"
                : "var(--cinnabar)",
          }}
        />
      </div>

      {/* Card on table — was `flex-1 min-h-0` which expanded to fill
          all vertical space, leaving a massive gap between the prompt
          and the player's hand. User: "明明空间那么大，为什么我们的
          牌还要离得那么远?". Now the prompt sits at its natural
          height; the Hand sits right below it. */}
      <div className="flex items-center justify-center">
        <div
          className="relative w-full rounded-3xl bg-surface px-4 py-4 sm:px-6 sm:py-5 flex flex-col items-center justify-center overflow-hidden"
          style={{
            boxShadow: "0 8px 18px -6px var(--border), inset 0 1px 0 rgba(255,255,255,0.5)",
          }}
        >
          {/* Removed corner 墨 watermarks + "{bot.name} 出的牌 ·
              {meta.en}" eyebrow per user "把那些不必要的介绍全部
              去掉". The prompt itself communicates the round. */}
          {mode === "pinyin" ? (
            <PinyinPrompt card={card} revealed={revealed} />
          ) : (
            <SplitPrompt card={card} revealed={revealed} />
          )}
          {revealed && (
            <div className="text-xs text-muted-foreground mt-3 italic text-center">
              {card.pinyin} · {card.meaning}
            </div>
          )}
        </div>
      </div>

      {/* Hand — top-of-tray label dropped per "不必要的介绍全部去掉".
          The hand is its own affordance (it's a row of cards, the
          fan tilt + lift makes intent obvious). */}
      <div className="shrink-0 mt-2">
        <Hand
          // Round-scoped key forces React to unmount + remount the
          // full hand whenever the card swaps. Without this, iOS held
          // a stuck :hover / :focus state on the 4th card after a
          // previous round selected it ("下一局第四张牌还是会凸起来").
          key={card.hand.join("|")}
          card={card}
          myPick={myPick}
          myStatus={myStatus}
          revealed={revealed}
          mode={mode}
          onChoose={onChoose}
        />
      </div>

      <div className="text-[11px] text-muted-foreground tabular-nums text-center">
        {revealed
          ? winner === "me"
            ? "你赢了这轮"
            : winner === "opp"
              ? `${bot.name} 抢先了`
              : "都没接住"
          : `${(timeLeft / 1000).toFixed(1)}s left`}
      </div>
    </div>
  );
}

// ---- Duolingo-style poker-card hand ----

const HAND_INDEX = ["一", "二", "三", "四"];
const HAND_ROTATIONS = [-5, -1.5, 1.5, 5]; // base "fan" tilt

function Hand({
  card,
  myPick,
  myStatus,
  revealed,
  mode,
  onChoose,
}: {
  card: DuelCard;
  myPick: number | null;
  myStatus: MyStatus;
  revealed: boolean;
  mode: GameMode;
  onChoose: (idx: number) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const isHanziHand = mode !== "pinyin";
  const disabled = myStatus !== "waiting" || revealed;

  return (
    // pt-3 pb-2 (was pt-8 pb-3) — cards lift into view without
    // pushing the entire hand off-screen. User: "我还是得下滑才能
    // 看到我的牌". Removed border-2 from each card too — color
    // saturation alone communicates state.
    <div className="flex justify-center items-end pt-3 pb-2 select-none">
      {card.hand.map((c, idx) => {
        const isCorrect = idx === card.answerIdx;
        const isPicked = idx === myPick;
        const isHovered = !disabled && hoveredIdx === idx;

        // Background only — no border. State is communicated by bg
        // saturation + shadow lift. User: "游戏界面也不要加边框，
        // 加了边框感觉很丑".
        let bgColor = "var(--surface)";
        if (revealed) {
          if (isCorrect) {
            bgColor = "color-mix(in srgb, var(--jade-soft) 75%, var(--surface))";
          } else if (isPicked) {
            bgColor = "color-mix(in srgb, var(--cinnabar-soft) 65%, var(--surface))";
          } else {
            bgColor = "var(--background)";
          }
        } else if (isPicked) {
          if (myStatus === "correct") {
            bgColor = "color-mix(in srgb, var(--jade-soft) 75%, var(--surface))";
          } else if (myStatus === "wrong") {
            bgColor = "color-mix(in srgb, var(--cinnabar-soft) 65%, var(--surface))";
          }
        } else if (myStatus !== "waiting") {
          bgColor = "var(--background)";
        }

        // Card lift + tilt
        const baseRot = HAND_ROTATIONS[idx] ?? 0;
        const isFadedOut = revealed && !isCorrect && !isPicked;
        const rot = isPicked || isHovered ? 0 : baseRot;
        // Smaller lift — was -28 / -14 which pushed picked cards
        // off the top of small phone viewports. -16 / -8 keeps the
        // animation visible without ever clipping.
        const lift = isPicked ? -16 : isHovered ? -8 : 0;
        const scale = isPicked ? 1.06 : 1;

        // Stacked layered shadow — deeper when lifted
        const baseShadow =
          "0 2px 4px rgba(0,0,0,0.10), 0 8px 18px -10px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.55)";
        const hoverShadow =
          "0 4px 8px rgba(0,0,0,0.12), 0 18px 30px -10px rgba(0,0,0,0.32), inset 0 1px 0 rgba(255,255,255,0.6)";
        const pickedShadow =
          "0 6px 10px rgba(0,0,0,0.18), 0 28px 40px -14px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.65)";

        const zIndex = isPicked ? 60 : isHovered ? 50 : 10 + idx;
        // Cards shrank from 130 → 100px max, so overlap tightens too
        // (-36 → -28) to keep the fan visually dense without gaps.
        const overlap = idx === 0 ? 0 : -28;

        const indexColor = isPicked
          ? "text-foreground/70"
          : "text-muted-foreground/45";

        return (
          <div
            key={`${c}-${idx}`}
            className="transition-transform duration-300 ease-out"
            style={{
              marginLeft: overlap,
              zIndex,
              transform: `rotate(${rot}deg) translateY(${lift}px) scale(${scale})`,
              transformOrigin: "50% 110%",
              opacity: isFadedOut ? 0.45 : 1,
            }}
            onMouseEnter={() => !disabled && setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx((h) => (h === idx ? null : h))}
          >
            <button
              type="button"
              onClick={() => onChoose(idx)}
              disabled={disabled}
              aria-label={`Card ${idx + 1}: ${c}`}
              className="relative block rounded-2xl overflow-hidden transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
              style={{
                // User: "牌还是需要往下滑才能看到。建议把这个缩小".
                // Shrunk from 82-130 → 64-100px so 4 cards + the
                // prompt card fit on every phone WITHOUT scrolling.
                width: "clamp(64px, 17vw, 100px)",
                aspectRatio: "3 / 4.2",
                background: bgColor,
                backgroundImage:
                  "radial-gradient(circle at 22% 18%, rgba(0,0,0,0.05) 0 1.2px, transparent 1.6px), radial-gradient(circle at 78% 82%, rgba(0,0,0,0.05) 0 1.2px, transparent 1.6px)",
                backgroundSize: "26px 26px",
                boxShadow: isPicked
                  ? pickedShadow
                  : isHovered
                    ? hoverShadow
                    : baseShadow,
              }}
            >
              {/* Top-left index */}
              <span
                className={`absolute top-1.5 left-2 font-hanzi text-[11px] leading-none ${indexColor}`}
                style={{ fontWeight: 700 }}
                aria-hidden
              >
                {HAND_INDEX[idx]}
              </span>

              {/* Center content */}
              <span
                className={`absolute inset-x-1 inset-y-5 grid place-items-center text-center ${
                  isHanziHand
                    ? `font-hanzi leading-[0.95] ${
                        card.answerCharCount === 1
                          ? "text-[34px] sm:text-[44px]"
                          : "text-[22px] sm:text-[28px]"
                      }`
                    : "text-[11px] sm:text-sm font-semibold tracking-wide leading-tight px-1"
                }`}
                style={isHanziHand ? { fontWeight: 600 } : undefined}
              >
                {c}
              </span>

              {/* Bottom-right mirrored index */}
              <span
                className={`absolute bottom-1.5 right-2 font-hanzi text-[11px] leading-none rotate-180 ${indexColor}`}
                style={{ fontWeight: 700 }}
                aria-hidden
              >
                {HAND_INDEX[idx]}
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ---- Opponent's hand (4 face-down cards, one flips when bot plays) ----

function OpponentHand({
  playedIdx,
  playedChar,
  botStatus,
}: {
  playedIdx: number | null;
  playedChar: string | null;
  botStatus: BotStatus;
}) {
  return (
    <div className="flex justify-center items-start pt-2 pb-1 select-none">
      {[0, 1, 2, 3].map((idx) => {
        const isFlipped = playedIdx === idx && playedChar !== null;
        // Mirror the player's fan so it looks like across the table
        const rot = [5, 1.5, -1.5, -5][idx] ?? 0;
        const overlap = idx === 0 ? 0 : -22;
        const zIndex = isFlipped ? 30 : 10 + idx;
        const faceBorder =
          botStatus === "correct"
            ? "var(--jade)"
            : botStatus === "wrong"
              ? "var(--cinnabar)"
              : "var(--muted-foreground)";
        return (
          <div
            key={idx}
            className="transition-transform duration-300"
            style={{
              marginLeft: overlap,
              zIndex,
              transform: `rotate(${rot}deg) translateY(${isFlipped ? -4 : 0}px)`,
              transformOrigin: "50% 0%",
              perspective: 700,
            }}
          >
            <div
              className="relative transition-transform duration-700"
              style={{
                width: "clamp(54px, 14vw, 78px)",
                aspectRatio: "3 / 4.2",
                transformStyle: "preserve-3d",
                transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
              }}
            >
              {/* Back (default) */}
              <div
                className="absolute inset-0 rounded-xl"
                style={{
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  background:
                    "linear-gradient(135deg, var(--cinnabar) 0%, var(--cinnabar-deep) 100%)",
                  backgroundImage:
                    "repeating-linear-gradient(45deg, transparent 0 8px, rgba(255,255,255,0.12) 8px 16px)",
                  boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.16), 0 5px 9px -3px rgba(0,0,0,0.18), 0 8px 16px -6px rgba(0,0,0,0.28)",
                }}
              >
                <span
                  className="absolute inset-0 grid place-items-center font-hanzi text-white/30"
                  style={{ fontSize: "1.6em", fontWeight: 700 }}
                  aria-hidden
                >
                  墨
                </span>
              </div>

              {/* Face (revealed when flipped) */}
              <div
                className="absolute inset-0 rounded-xl grid place-items-center"
                style={{
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  background: "var(--surface)",
                  border: `2px solid ${faceBorder}`,
                  boxShadow: "0 5px 9px -3px rgba(0,0,0,0.12), 0 10px 22px -8px rgba(0,0,0,0.32), inset 0 1px 0 rgba(255,255,255,0.55)",
                }}
              >
                <span
                  className="font-hanzi text-foreground px-1 text-center leading-none"
                  style={{ fontSize: "clamp(16px, 3.6vw, 24px)", fontWeight: 600 }}
                >
                  {playedChar ?? ""}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SplitPrompt({
  card,
  revealed,
}: {
  card: DuelCard;
  revealed: boolean;
}) {
  const size = "clamp(48px,11vw,92px)";
  return (
    <div
      className="font-hanzi leading-none tracking-tight flex items-center justify-center gap-3 sm:gap-4 flex-wrap"
      style={{ fontWeight: 600 }}
    >
      <span className="text-cinnabar-deep" style={{ fontSize: size }}>
        {card.prompt}
      </span>
      {revealed ? (
        <span
          className="text-foreground fade-up"
          style={{ fontSize: size }}
        >
          {card.answer}
        </span>
      ) : (
        <HiddenChars count={card.answerCharCount} fontSizeRem={size} />
      )}
    </div>
  );
}

function PinyinPrompt({ card, revealed }: { card: DuelCard; revealed: boolean }) {
  return (
    <div>
      <div
        className="font-hanzi text-cinnabar-deep leading-[0.95]"
        style={{ fontSize: "clamp(56px,14vw,112px)", fontWeight: 600 }}
      >
        {card.prompt}
      </div>
      {revealed && (
        <div className="text-base text-foreground tracking-wide mt-2 font-semibold">
          {card.answer}
        </div>
      )}
    </div>
  );
}

function ScoreSlot({
  label,
  value,
  tone,
  avatar,
  hue,
  rank,
  status,
  reverse,
}: {
  label: string;
  value: number;
  tone: "idle" | "win" | "lose";
  avatar: string;
  hue: number;
  rank: Rank;
  status: MyStatus | BotStatus;
  reverse?: boolean;
}) {
  const animatedValue = useCountUp(value);
  const thinking = status === "waiting" || status === "thinking";
  const pip = thinking
    ? null
    : status === "correct"
      ? { ch: "✓", color: "var(--jade-deep)", bg: "var(--jade-soft)" }
      : status === "wrong"
        ? { ch: "✕", color: "var(--cinnabar-deep)", bg: "var(--cinnabar-soft)" }
        : { ch: "—", color: "var(--muted-foreground)", bg: "var(--muted)" };
  const outline =
    tone === "win"
      ? "3px solid var(--jade)"
      : tone === "lose"
        ? "3px solid var(--cinnabar)"
        : "none";
  // Subtle scale pop when this side just scored
  const popScale = tone === "win" ? "scale(1.06)" : "scale(1)";
  return (
    <div className={`flex items-center gap-3 ${reverse ? "flex-row-reverse" : ""}`}>
      <div className="relative shrink-0">
        <div
          className="grid place-items-center w-12 h-12 rounded-full font-hanzi text-xl transition-transform duration-300"
          style={{
            background: `hsl(${hue} 60% 80%)`,
            color: `hsl(${hue} 45% 25%)`,
            fontWeight: 700,
            outline,
            transform: popScale,
          }}
        >
          {avatar}
        </div>
        {thinking && <ThinkingDot corner={reverse ? "left" : "right"} />}
        {pip && (
          <span
            className={`absolute ${reverse ? "-bottom-1 -left-1" : "-bottom-1 -right-1"} grid place-items-center w-5 h-5 rounded-full text-[11px] font-bold fade-up`}
            style={{ background: pip.bg, color: pip.color }}
            aria-hidden
          >
            {pip.ch}
          </span>
        )}
      </div>
      <div className={`min-w-0 ${reverse ? "text-right" : ""}`}>
        <div className="text-sm font-bold tracking-tight truncate">{label}</div>
        <div className="text-[10px] text-muted-foreground">{tierLabel(rank)}</div>
        <div
          className="text-xl font-extrabold tabular-nums leading-none mt-0.5 transition-colors"
          style={{
            color: tone === "win" ? "var(--jade-deep)" : undefined,
          }}
        >
          {Math.round(animatedValue)}
        </div>
      </div>
    </div>
  );
}

// ============ Result ============

function ResultView({
  bot,
  me,
  opp,
  delta,
  myRank,
  prevRank,
  onPlayAgain,
  onExit,
}: {
  bot: Bot;
  me: number;
  opp: number;
  delta: number;
  myRank: Rank;
  prevRank: Rank | null;
  onPlayAgain: () => void;
  onExit: () => void;
}) {
  const won = me > opp;
  const draw = me === opp;
  const title = won ? "Victory" : draw ? "Draw" : "Defeat";
  const seal = won ? "胜" : draw ? "和" : "败";
  const tint = won
    ? "text-jade-deep"
    : draw
      ? "text-muted-foreground"
      : "text-cinnabar-deep";

  // Count-ups for the score + LP delta — start from 0 and animate.
  const [showCount, setShowCount] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setShowCount(true), 220);
    return () => window.clearTimeout(t);
  }, []);
  const animMe = useCountUp(showCount ? me : 0, 800);
  const animOpp = useCountUp(showCount ? opp : 0, 800);
  const animDelta = useCountUp(showCount ? delta : 0, 900);

  // Promotion / demotion detection
  const promoted =
    prevRank &&
    (myRank.tierIdx > prevRank.tierIdx ||
      (myRank.tierIdx === prevRank.tierIdx && myRank.subIdx > prevRank.subIdx));
  const demoted =
    prevRank &&
    (myRank.tierIdx < prevRank.tierIdx ||
      (myRank.tierIdx === prevRank.tierIdx && myRank.subIdx < prevRank.subIdx));

  // Juice: sound + haptic + confetti on mount, tuned to the outcome.
  // Promotion gets the heaviest celebration; ordinary win = chime;
  // loss = soft thunk; draw = neutral.
  useEffect(() => {
    if (promoted) {
      hapticTriumph();
      soundComplete();
    } else if (won) {
      hapticSuccess();
      soundCorrect();
      // small sparkle a beat later for "you won" feel
      window.setTimeout(() => soundCombo(), 220);
    } else if (draw) {
      hapticSuccess();
    } else {
      hapticError();
      soundWrong();
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // LP progress bar — shows current sub-tier filling as you accumulate
  // points. Animates from prev → new on result. Caps at 100.
  const prevLp = prevRank?.points ?? myRank.points;
  const newLp = Math.min(100, myRank.points);
  const [lpShown, setLpShown] = useState(prevLp);
  useEffect(() => {
    const t = window.setTimeout(() => setLpShown(newLp), 350);
    return () => window.clearTimeout(t);
  }, [newLp]);

  return (
    <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10 text-center fade-up relative overflow-hidden">
      {/* Confetti only on a win or a promotion — make the moment feel
          earned. Auto-fades after 1.6s. */}
      {(won || promoted) && <ConfettiBurst />}

      <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-2">
        {title}
      </div>
      <div
        className={`spring font-hanzi text-[112px] sm:text-[160px] leading-none mb-3 ${tint}`}
        style={{
          fontWeight: 600,
          filter: won
            ? "drop-shadow(0 0 24px color-mix(in oklab, var(--jade) 50%, transparent))"
            : undefined,
        }}
      >
        {seal}
      </div>

      <div className="text-3xl font-extrabold tabular-nums mb-1">
        {Math.round(animMe)}{" "}
        <span className="text-muted-foreground">-</span>{" "}
        {Math.round(animOpp)}
      </div>
      <div className="text-sm text-muted-foreground mb-6">vs {bot.name}</div>

      {promoted && (
        <div className="inline-flex items-center gap-2 mb-5 rounded-full bg-jade-soft border border-jade/30 px-4 py-1.5 text-jade-deep text-xs font-extrabold tracking-tight fade-up">
          <span className="font-hanzi text-base">升</span>
          晋级 · Promoted to {tierLabel(myRank)}
        </div>
      )}
      {demoted && (
        <div className="inline-flex items-center gap-2 mb-5 rounded-full bg-cinnabar-soft border border-cinnabar/30 px-4 py-1.5 text-cinnabar-deep text-xs font-extrabold tracking-tight fade-up">
          <span className="font-hanzi text-base">降</span>
          降段 · Dropped to {tierLabel(myRank)}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-background px-5 py-4 mb-6 max-w-sm mx-auto">
        <div className="flex items-center gap-4 mb-3">
          <TierBadge rank={myRank} size="md" />
          <div
            className="text-2xl font-extrabold tabular-nums transition-colors ml-auto"
            style={{
              color:
                delta > 0
                  ? "var(--jade-deep)"
                  : delta < 0
                    ? "var(--cinnabar-deep)"
                    : undefined,
            }}
          >
            {delta > 0 ? "+" : ""}
            {Math.round(animDelta)}{" "}
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-[0.18em]">
              LP
            </span>
          </div>
        </div>
        {/* LP progress bar within current sub-tier (0-100). Animates from
            the old value to the new one so you SEE the points being
            earned, not just a number changing. */}
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full transition-all duration-700 ease-out"
            style={{
              width: `${lpShown}%`,
              background: delta < 0 ? "var(--cinnabar)" : "var(--jade)",
            }}
          />
        </div>
        <div className="text-[10px] font-bold tabular-nums text-muted-foreground mt-1.5 text-right">
          {Math.round(lpShown)} / 100
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onPlayAgain}
          className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-foreground text-background text-sm font-bold hover:brightness-110 active:scale-[0.97] transition-all"
        >
          再来一局 · Play again →
        </button>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center justify-center h-11 px-5 rounded-full border-2 border-border bg-background text-foreground text-sm font-bold hover:border-foreground/40 transition-colors"
        >
          ← All games
        </button>
      </div>
    </div>
  );
}

/** Mid-match quit confirmation — now a drag-to-dismiss bottom Sheet.
 *  Was a centered floating dialog (read as "web"). User feedback: "it
 *  still doesn't look like an App". Sheet is the canonical iOS pattern. */
function QuitDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Sheet open onClose={onCancel} ariaLabel="Quit match?">
      <div
        aria-hidden
        className="mx-auto mb-3 grid place-items-center w-12 h-12 rounded-full bg-cinnabar-soft text-cinnabar-deep font-hanzi text-2xl"
        style={{ fontWeight: 700 }}
      >
        退
      </div>
      <h2 className="text-xl font-extrabold tracking-tight text-center mb-1.5">
        真的要退出吗？
      </h2>
      <p className="text-sm text-muted-foreground leading-relaxed text-center mb-5">
        Leaving now <strong className="text-foreground">forfeits the match</strong>
        {" "}— it counts as a loss and your LP will drop.
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-full bg-foreground text-background text-sm font-extrabold tracking-tight hover:brightness-110 transition"
        >
          继续打
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="h-11 rounded-full bg-transparent border-2 border-cinnabar text-cinnabar-deep text-sm font-extrabold tracking-tight hover:bg-cinnabar-soft transition"
        >
          退出
        </button>
      </div>
    </Sheet>
  );
}
