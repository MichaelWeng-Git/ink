"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Volume2 } from "lucide-react";
import { getDeviceId, getDisplayName, setDisplayName } from "@/lib/device";
import { speak } from "@/lib/speak";
import { splitPinyin, toneColor } from "@/lib/pinyin";
import {
  nextExercise,
  normalizePinyin,
  type ChoiceExercise,
  type TypeExercise,
} from "@/lib/challenge-game";
import type { ChallengeType } from "@/lib/daily-challenge";
import type { HSKCourseLevel } from "@/lib/hsk-courses";

type RoomStatus = "lobby" | "playing" | "done";

type Player = {
  device_id: string;
  display_name: string;
  score: number;
  correct: number;
  finished_at: string | null;
  joined_at: string;
};

type Room = {
  code: string;
  hostDevice: string;
  level: HSKCourseLevel;
  type: ChallengeType;
  status: RoomStatus;
  startedAt: string | null;
  players: Player[];
};

const ROUND_SECONDS = 60;
const WRONG_PENALTY_SEC = 3;
const POLL_MS = 1500;

const TYPE_TINT: Record<
  ChallengeType,
  { ink: string; solid: string; deep: string; soft: string }
> = {
  vocab:   { ink: "text-cinnabar-deep", solid: "bg-cinnabar", deep: "var(--cinnabar-deep)", soft: "var(--cinnabar-soft)" },
  reading: { ink: "text-sky-deep",      solid: "bg-sky",      deep: "var(--sky-deep)",      soft: "var(--sky-soft)" },
  writing: { ink: "text-plum",          solid: "bg-plum",     deep: "var(--plum)",          soft: "var(--plum-soft)" },
  mixed:   { ink: "text-jade-deep",     solid: "bg-jade",     deep: "var(--jade-deep)",     soft: "var(--jade-soft)" },
};

function TonedPinyin({ pinyin }: { pinyin: string }) {
  const parts = splitPinyin(pinyin);
  return (
    <span className="tracking-wide">
      {parts.map((p, idx) => (
        <span
          key={idx}
          style={{ color: toneColor(p.tone) }}
          className="font-semibold"
        >
          {p.syllable}
          {idx < parts.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

export default function RoomFlow({ code }: { code: string }) {
  const [mounted, setMounted] = useState(false);
  const [deviceId, setDevId] = useState("");
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [name, setName] = useState("");
  const [submittedName, setSubmittedName] = useState(false);
  const [reportedScore, setReportedScore] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDevId(getDeviceId());
    setName(getDisplayName());
  }, []);

  // Poll for room state
  useEffect(() => {
    if (!mounted) return;
    let stopped = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
        if (res.status === 404) {
          setNotFound(true);
          return;
        }
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          setError(j.error || `HTTP ${res.status}`);
          return;
        }
        const r = (await res.json()) as Room;
        if (!stopped) setRoom(r);
      } catch (e) {
        if (!stopped) setError(e instanceof Error ? e.message : "Network error");
      }
    };
    void tick();
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [mounted, code]);

  if (!mounted) {
    return <div className="rounded-3xl border border-border bg-surface h-[60vh]" />;
  }
  if (notFound) {
    return <RoomMissing code={code} />;
  }
  if (!room) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-10 text-center text-muted-foreground">
        加载房间 {code}…
      </div>
    );
  }

  const tint = TYPE_TINT[room.type];
  const isHost = room.hostDevice === deviceId;
  const me = room.players.find((p) => p.device_id === deviceId);

  // Need to enter name + join the room
  if (!me && room.status === "lobby" && !submittedName) {
    return (
      <NamePrompt
        code={room.code}
        tint={tint}
        defaultName={name}
        onJoin={async (n) => {
          setName(n);
          setDisplayName(n);
          const res = await fetch(`/api/rooms/${room.code}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              action: "join",
              deviceId,
              displayName: n,
            }),
          });
          if (res.ok) {
            setSubmittedName(true);
          } else {
            const j = await res.json().catch(() => ({}));
            setError(j.error || "Could not join");
          }
        }}
        error={error}
      />
    );
  }

  if (!me && room.status !== "lobby") {
    return (
      <div className="rounded-3xl border border-border bg-surface p-10 text-center">
        <div className="font-hanzi text-5xl mb-3 text-muted-foreground">迟</div>
        <h2 className="text-xl font-extrabold mb-2">游戏已经开始</h2>
        <p className="text-sm text-muted-foreground mb-5">
          The host has started this round already. Catch the next one.
        </p>
        <Link
          href="/game"
          className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-foreground text-background text-sm font-bold"
        >
          Back to games
        </Link>
      </div>
    );
  }

  if (room.status === "lobby") {
    return (
      <Lobby
        room={room}
        isHost={isHost}
        deviceId={deviceId}
        tint={tint}
        onStart={async () => {
          await fetch(`/api/rooms/${room.code}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: "start", deviceId }),
          });
        }}
      />
    );
  }

  if (room.status === "playing") {
    // Already reported? Show waiting screen.
    if (me?.finished_at || reportedScore) {
      return <WaitingForOthers room={room} deviceId={deviceId} tint={tint} />;
    }
    return (
      <GameView
        type={room.type}
        level={room.level}
        tint={tint}
        onFinish={async (score, correct) => {
          setReportedScore(true);
          await fetch(`/api/rooms/${room.code}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              action: "score",
              deviceId,
              score,
              correct,
            }),
          });
        }}
      />
    );
  }

  // status === "done"
  return <Results room={room} deviceId={deviceId} tint={tint} />;
}

// ─── Subviews ────────────────────────────────────────────────────

function RoomMissing({ code }: { code: string }) {
  return (
    <div className="rounded-3xl border border-border bg-surface p-10 text-center">
      <div className="font-hanzi text-5xl mb-3 text-cinnabar-deep">空</div>
      <h2 className="text-xl font-extrabold mb-1">房号 {code} 没找到</h2>
      <p className="text-sm text-muted-foreground mb-5">
        The code might be wrong, or the room expired.
      </p>
      <Link
        href="/game"
        className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-foreground text-background text-sm font-bold"
      >
        Back to games
      </Link>
    </div>
  );
}

function NamePrompt({
  code,
  tint,
  defaultName,
  onJoin,
  error,
}: {
  code: string;
  tint: (typeof TYPE_TINT)[ChallengeType];
  defaultName: string;
  onJoin: (name: string) => void;
  error: string | null;
}) {
  const [value, setValue] = useState(defaultName);
  return (
    <section
      className="rounded-3xl border-2 bg-surface p-7 sm:p-9 fade-up"
      style={{
        borderColor: tint.deep,
        boxShadow: `0 8px 18px -6px ${tint.deep}`,
      }}
    >
      <div className={`text-[11px] uppercase tracking-[0.22em] ${tint.ink} font-bold mb-1`}>
        Room {code}
      </div>
      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-4">
        Your name
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && value.trim()) onJoin(value.trim());
          }}
          maxLength={20}
          placeholder="你的昵称"
          className="flex-1 min-w-[200px] h-12 px-4 rounded-2xl border-2 border-border bg-background text-base font-bold focus-visible:outline-none focus-visible:border-foreground/50"
        />
        <button
          type="button"
          onClick={() => onJoin(value.trim())}
          disabled={!value.trim()}
          className={`inline-flex items-center justify-center h-12 px-6 rounded-2xl text-base font-extrabold text-white ${tint.solid} disabled:opacity-40 active:scale-[0.97] transition-all`}
          style={{ boxShadow: `0 6px 12px -4px ${tint.deep}` }}
        >
          加入 →
        </button>
      </div>
      {error && (
        <div className="mt-3 text-sm text-cinnabar-deep">{error}</div>
      )}
    </section>
  );
}

function Lobby({
  room,
  isHost,
  deviceId,
  tint,
  onStart,
}: {
  room: Room;
  isHost: boolean;
  deviceId: string;
  tint: (typeof TYPE_TINT)[ChallengeType];
  onStart: () => Promise<void>;
}) {
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState(false);
  const TYPE_LABEL: Record<ChallengeType, string> = {
    vocab: "词义",
    reading: "填空",
    writing: "拼音",
    mixed: "综合",
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="space-y-5 fade-up">
      {/* Kahoot-style giant room code card */}
      <section
        className="rounded-3xl text-center py-10 sm:py-14 px-6 relative overflow-hidden"
        style={{
          background: tint.soft,
          border: `2px solid ${tint.deep}`,
          boxShadow: `0 10px 24px -8px ${tint.deep}, 0 24px 60px -20px rgba(0,0,0,0.25)`,
        }}
      >
        <span
          aria-hidden
          className="absolute -right-20 -top-20 w-72 h-72 rounded-full opacity-30 pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${tint.deep} 0%, transparent 70%)`,
          }}
        />
        <span
          aria-hidden
          className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full opacity-20 pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${tint.deep} 0%, transparent 70%)`,
          }}
        />

        <div className={`relative text-[11px] uppercase tracking-[0.32em] ${tint.ink} font-extrabold mb-3`}>
          Join with code · 房号
        </div>
        <button
          type="button"
          onClick={copyCode}
          aria-label="Copy code"
          className="relative font-mono text-[80px] sm:text-[128px] font-extrabold tracking-[0.12em] tabular-nums leading-none cursor-pointer transition-transform active:scale-[0.98] hover:scale-[1.01]"
          style={{ color: tint.deep, fontWeight: 900 }}
        >
          {room.code}
        </button>
        <div className="relative mt-4 text-sm text-foreground/70 inline-flex items-center gap-2">
          <span>{copied ? "✓ Copied" : "Tap the code to copy"}</span>
          <span aria-hidden>·</span>
          <span className="font-bold">HSK {room.level}</span>
          <span aria-hidden>·</span>
          <span className="font-bold">{TYPE_LABEL[room.type]}</span>
        </div>
      </section>

      {/* Players — card-battle row */}
      <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold">
            Players
          </div>
          <div className="text-sm font-extrabold tabular-nums">
            {room.players.length}
          </div>
        </div>

        {room.players.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center italic">
            Waiting for players to join…
          </div>
        ) : (
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 stagger">
            {room.players.map((p, i) => {
              const isMe = p.device_id === deviceId;
              const isTheHost = p.device_id === room.hostDevice;
              const accent = isTheHost
                ? { bg: "bg-cinnabar", deep: "var(--cinnabar-deep)" }
                : { bg: "bg-jade", deep: "var(--jade-deep)" };
              return (
                <li
                  key={p.device_id}
                  className="fade-up rounded-2xl border-2 bg-background p-3 flex items-center gap-3"
                  style={{
                    borderColor: isMe ? accent.deep : "var(--border)",
                    boxShadow: `0 5px 9px -3px ${isMe ? accent.deep : "var(--border)"}`,
                    ["--i" as never]: i,
                  } as React.CSSProperties}
                >
                  <span
                    className={`grid place-items-center w-10 h-10 rounded-xl ${accent.bg} text-white font-hanzi text-xl shrink-0`}
                    style={{
                      fontWeight: 700,
                      boxShadow: `0 4px 6px -2px ${accent.deep}`,
                    }}
                    aria-hidden
                  >
                    {isTheHost ? "主" : "入"}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">
                      {p.display_name}
                      {isMe && (
                        <span className="ml-1 text-muted-foreground font-semibold">
                          · 你
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-bold">
                      {isTheHost ? "Host" : "Player"}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Start / waiting */}
      <div className="flex items-center justify-center pt-1">
        {isHost ? (
          <button
            type="button"
            onClick={async () => {
              setStarting(true);
              await onStart();
            }}
            disabled={starting || room.players.length === 0}
            className={`inline-flex items-center justify-center h-16 px-10 rounded-full text-white text-lg font-extrabold tracking-tight ${tint.solid} active:scale-[0.97] transition-all hover:brightness-110 disabled:opacity-50`}
            style={{ boxShadow: `0 8px 18px -6px ${tint.deep}` }}
          >
            {starting
              ? "Starting…"
              : `Start (${room.players.length})`}
          </button>
        ) : (
          <div className="text-sm text-muted-foreground italic">
            Waiting for the host…
          </div>
        )}
      </div>
    </div>
  );
}

function WaitingForOthers({
  room,
  deviceId,
  tint,
}: {
  room: Room;
  deviceId: string;
  tint: (typeof TYPE_TINT)[ChallengeType];
}) {
  const me = room.players.find((p) => p.device_id === deviceId);
  const finished = room.players.filter((p) => p.finished_at).length;
  return (
    <section
      className="rounded-3xl border-2 bg-surface p-7 sm:p-9 text-center fade-up"
      style={{
        borderColor: tint.deep,
        boxShadow: `0 8px 18px -6px ${tint.deep}`,
      }}
    >
      <div className="font-hanzi text-5xl mb-3 text-jade-deep">完</div>
      <h2 className="text-2xl font-extrabold mb-1">你完成了！</h2>
      <p className="text-muted-foreground mb-5">
        分数 <span className="font-extrabold text-foreground tabular-nums">{me?.score ?? 0}</span> · 等其他人…
      </p>
      <div className="text-sm text-muted-foreground">
        {finished} / {room.players.length} 已完成
      </div>
    </section>
  );
}

function Results({
  room,
  deviceId,
  tint,
}: {
  room: Room;
  deviceId: string;
  tint: (typeof TYPE_TINT)[ChallengeType];
}) {
  const ranked = [...room.players].sort((a, b) => b.score - a.score);
  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  // Podium order on screen: 2nd, 1st (tall middle), 3rd
  const podium = [top3[1], top3[0], top3[2]].filter(Boolean);
  const PODIUM_META = [
    { rank: 2, h: "h-28 sm:h-32", bg: "bg-jade", deep: "var(--jade-deep)", medal: "银" },
    { rank: 1, h: "h-36 sm:h-44", bg: "bg-cinnabar", deep: "var(--cinnabar-deep)", medal: "金" },
    { rank: 3, h: "h-24 sm:h-28", bg: "bg-sky", deep: "var(--sky-deep)", medal: "铜" },
  ];

  return (
    <div className="space-y-5 fade-up">
      <section
        className="rounded-3xl border-2 bg-surface p-6 sm:p-8 relative overflow-hidden"
        style={{
          borderColor: tint.deep,
          boxShadow: `0 8px 18px -6px ${tint.deep}`,
        }}
      >
        <span
          aria-hidden
          className="absolute -right-16 -top-16 w-56 h-56 rounded-full opacity-25 pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${tint.deep} 0%, transparent 70%)`,
          }}
        />
        <div className="relative text-center mb-6">
          <div className={`text-[11px] uppercase tracking-[0.22em] ${tint.ink} font-bold mb-2`}>
            Room {room.code} · 结果
          </div>
          <h2 className="text-3xl sm:text-[40px] font-extrabold tracking-tight">
            Final standings
          </h2>
        </div>

        {/* Podium */}
        {top3.length > 0 && (
          <div className="relative grid grid-cols-3 items-end gap-3 sm:gap-4 mb-6 max-w-xl mx-auto">
            {podium.map((p, idx) => {
              const meta = PODIUM_META[idx];
              const isMe = p.device_id === deviceId;
              return (
                <div key={p.device_id} className="flex flex-col items-center">
                  <div
                    className="text-3xl sm:text-4xl mb-1.5"
                    aria-hidden
                  >
                    {meta.medal}
                  </div>
                  <div
                    className={`w-full text-center rounded-t-2xl ${meta.bg} text-white px-2 pt-3 pb-2 font-extrabold ${
                      isMe ? "ring-4 ring-foreground/20" : ""
                    } ${meta.h} flex flex-col items-center justify-end`}
                    style={{ boxShadow: `inset 0 4px 0 ${meta.deep}` }}
                  >
                    <div className="text-2xl sm:text-3xl font-extrabold tabular-nums leading-none mb-1">
                      {p.score}
                    </div>
                    <div className="text-xs font-bold truncate max-w-full px-1">
                      {p.display_name}
                      {isMe && <span className="opacity-80"> · 你</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Rest of the players */}
        {rest.length > 0 && (
          <ol className="relative space-y-2 mb-2">
            {rest.map((p, i) => {
              const rank = i + 4;
              const isMe = p.device_id === deviceId;
              return (
                <li
                  key={p.device_id}
                  className={`flex items-center justify-between rounded-xl px-4 py-2.5 border bg-background ${
                    isMe ? "border-foreground" : "border-border"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="grid place-items-center w-8 h-8 rounded-xl text-[12px] font-extrabold bg-muted text-muted-foreground tabular-nums">
                      {rank}
                    </span>
                    <span className="text-sm font-bold">
                      {p.display_name}
                      {isMe && (
                        <span className="ml-1.5 text-xs text-muted-foreground">
                          · 你
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="text-base font-extrabold tabular-nums">
                    {p.score}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="flex flex-wrap gap-2.5 justify-center">
        <Link
          href="/game"
          className="inline-flex items-center justify-center h-12 px-5 rounded-full bg-background border-2 border-border text-sm font-bold hover:border-foreground/30 transition-colors"
        >
          回主页
        </Link>
        <Link
          href="/game"
          className={`inline-flex items-center justify-center h-12 px-7 rounded-full text-white text-sm font-extrabold ${tint.solid}`}
          style={{ boxShadow: `0 6px 12px -4px ${tint.deep}` }}
        >
          再开一局 →
        </Link>
      </div>
    </div>
  );
}

// ─── Game view (full-screen overlay) ─────────────────────────────

function GameView({
  type,
  level,
  tint,
  onFinish,
}: {
  type: ChallengeType;
  level: HSKCourseLevel;
  tint: (typeof TYPE_TINT)[ChallengeType];
  onFinish: (score: number, correct: number) => void;
}) {
  const [exercise, setExercise] = useState(() => nextExercise(type, level));
  const [timeLeftMs, setTimeLeftMs] = useState(ROUND_SECONDS * 1000);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [combo, setCombo] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [shake, setShake] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const finished = useRef(false);
  const advanceTimer = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeftMs((t) => {
        if (t <= 100) {
          window.clearInterval(id);
          return 0;
        }
        return t - 100;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (timeLeftMs > 0 || finished.current) return;
    finished.current = true;
    const attempted = correct + wrong;
    const accuracy = attempted === 0 ? 0 : correct / attempted;
    const raw =
      correct * 6 +
      Math.max(0, accuracy - 0.5) * 30 +
      Math.min(maxCombo, 10) * 1.5;
    const score = Math.max(0, Math.min(100, Math.round(raw)));
    onFinish(score, correct);
  }, [timeLeftMs, correct, wrong, maxCombo, onFinish]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => () => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
  }, []);

  const onCorrect = () => {
    setCorrect((c) => c + 1);
    setCombo((c) => {
      const next = c + 1;
      setMaxCombo((m) => Math.max(m, next));
      return next;
    });
  };
  const onWrong = () => {
    setWrong((w) => w + 1);
    setCombo(0);
    setTimeLeftMs((t) => Math.max(0, t - WRONG_PENALTY_SEC * 1000));
    setShake(true);
    setTimeout(() => setShake(false), 380);
  };

  const advanceToNext = () => {
    setExercise(nextExercise(type, level));
    setPicked(null);
    setRevealed(false);
    setTypedInput("");
  };

  const handleChoice = (idx: number) => {
    if (picked !== null || timeLeftMs <= 0) return;
    const ex = exercise as ChoiceExercise;
    setPicked(idx);
    setRevealed(true);
    if (idx === ex.answerIdx) onCorrect();
    else onWrong();
    advanceTimer.current = window.setTimeout(advanceToNext, 380);
  };

  const handleTypeSubmit = () => {
    if (revealed || timeLeftMs <= 0) return;
    const ex = exercise as TypeExercise;
    const guess = normalizePinyin(typedInput);
    if (!guess) return;
    setRevealed(true);
    if (guess === ex.answer) onCorrect();
    else onWrong();
    advanceTimer.current = window.setTimeout(advanceToNext, 500);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (timeLeftMs <= 0) return;
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (exercise.kind === "type-pinyin") return;
      const n = Number(e.key);
      if (n >= 1 && n <= (exercise as ChoiceExercise).choices.length && picked === null) {
        handleChoice(n - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise, picked, timeLeftMs]);

  const timeLeftSec = Math.ceil(timeLeftMs / 1000);
  const timePct = (timeLeftMs / (ROUND_SECONDS * 1000)) * 100;
  const lowTime = timeLeftMs <= 10_000;

  return (
    <Overlay>
      <div className={`w-full max-w-2xl flex flex-col h-full sm:h-auto sm:max-h-[90vh] ${shake ? "shake" : ""}`}>
        <div className="flex items-center gap-3 px-2 pt-2 sm:pt-0 mb-5">
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <div className={`text-[10px] uppercase tracking-[0.22em] ${tint.ink} font-bold`}>
                Multiplayer · 实时
              </div>
              <div
                className={`text-sm font-extrabold tabular-nums ${
                  lowTime ? "text-cinnabar-deep" : "text-foreground"
                }`}
              >
                {timeLeftSec}s
              </div>
            </div>
            <div className="h-3 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ease-linear ${
                  lowTime ? "bg-cinnabar" : tint.solid
                }`}
                style={{ width: `${timePct}%` }}
              />
            </div>
          </div>
          {combo >= 2 ? (
            <div className="flex items-center gap-1 px-2.5 h-9 rounded-full bg-cinnabar-soft/60 text-cinnabar-deep text-sm font-extrabold tabular-nums shrink-0">
              <span aria-hidden className="font-hanzi">连</span>
              <span>{combo}</span>
            </div>
          ) : (
            <div className="px-2.5 h-9 rounded-full bg-muted text-foreground text-sm font-extrabold tabular-nums grid place-items-center shrink-0">
              {correct}
            </div>
          )}
        </div>

        {exercise.kind === "type-pinyin" ? (
          <TypeCard
            ex={exercise}
            value={typedInput}
            onChange={setTypedInput}
            onSubmit={handleTypeSubmit}
            revealed={revealed}
            tint={tint}
          />
        ) : (
          <ChoiceCard
            ex={exercise}
            picked={picked}
            revealed={revealed}
            onPick={handleChoice}
            tint={tint}
          />
        )}
      </div>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-6px); }
          40%, 80% { transform: translateX(6px); }
        }
        .shake { animation: shake 0.35s ease-in-out; }
      `}</style>
    </Overlay>
  );
}

function ChoiceCard({
  ex,
  picked,
  revealed,
  onPick,
  tint,
}: {
  ex: ChoiceExercise;
  picked: number | null;
  revealed: boolean;
  onPick: (idx: number) => void;
  tint: (typeof TYPE_TINT)[ChallengeType];
}) {
  return (
    <div
      className="rounded-3xl border-2 bg-surface p-6 sm:p-8 relative overflow-hidden"
      style={{
        borderColor: tint.deep,
        boxShadow: `0 7px 15px -5px ${tint.deep}`,
      }}
    >
      <div className="mb-6 flex flex-col items-center text-center gap-3">
        {ex.prompt.hanzi && (
          <>
            <div
              className="font-hanzi text-[72px] sm:text-[96px] leading-[0.95] tracking-tight"
              style={{ fontWeight: 600 }}
            >
              {ex.prompt.hanzi}
            </div>
            {ex.prompt.pinyin && (
              <div className="text-base sm:text-lg">
                <TonedPinyin pinyin={ex.prompt.pinyin} />
              </div>
            )}
            <button
              type="button"
              onClick={() => ex.prompt.hanzi && speak(ex.prompt.hanzi)}
              aria-label="Listen"
              className="inline-flex items-center gap-2 h-9 px-3 rounded-full border-2 border-border bg-background text-xs font-bold text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden />
              Listen
            </button>
          </>
        )}
        {ex.prompt.sentence && (
          <div
            className="font-hanzi text-3xl sm:text-4xl leading-snug tracking-tight max-w-xl"
            style={{ fontWeight: 500 }}
          >
            {ex.prompt.sentence}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ex.choices.map((c, idx) => {
          const isCorrect = idx === ex.answerIdx;
          const isPicked = idx === picked;
          let stateCls =
            "border-border bg-background hover:border-foreground/40 hover:-translate-y-0.5 text-foreground";
          let inlineBg: string | undefined;
          let inlineColor: string | undefined;
          let shadow = "0 5px 9px -3px var(--border)";
          if (revealed) {
            if (isCorrect) {
              stateCls = "border-jade font-extrabold";
              inlineBg = "var(--jade)";
              inlineColor = "#fff";
              shadow = "0 6px 12px -4px var(--jade-deep)";
            } else if (isPicked) {
              stateCls = "border-cinnabar font-extrabold";
              inlineBg = "var(--cinnabar)";
              inlineColor = "#fff";
              shadow = "0 6px 12px -4px var(--cinnabar-deep)";
            } else {
              stateCls = "border-border bg-background opacity-40";
              shadow = "0 4px 6px -2px var(--border)";
            }
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onPick(idx)}
              disabled={picked !== null}
              className={`relative text-left rounded-2xl border-2 px-4 py-4 font-bold transition-all ${stateCls}`}
              style={{ boxShadow: shadow, background: inlineBg, color: inlineColor }}
            >
              <span className="inline-flex items-center gap-3">
                <span
                  className={`grid place-items-center w-7 h-7 rounded-xl text-[11px] font-extrabold shrink-0 ${
                    revealed && (isCorrect || isPicked)
                      ? "bg-white/25 text-white"
                      : "bg-muted/60 text-muted-foreground"
                  }`}
                  aria-hidden
                >
                  {idx + 1}
                </span>
                <span
                  className={
                    ex.kind === "cloze"
                      ? "font-hanzi text-2xl"
                      : "text-[15px] leading-snug"
                  }
                >
                  {c}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TypeCard({
  ex,
  value,
  onChange,
  onSubmit,
  revealed,
  tint,
}: {
  ex: TypeExercise;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  revealed: boolean;
  tint: (typeof TYPE_TINT)[ChallengeType];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, [ex]);

  const isRight = revealed && normalizePinyin(value) === ex.answer;

  return (
    <div
      className="rounded-3xl border-2 bg-surface p-6 sm:p-8 relative overflow-hidden"
      style={{ borderColor: tint.deep, boxShadow: `0 7px 15px -5px ${tint.deep}` }}
    >
      <div className="mb-5 flex flex-col items-center text-center gap-3">
        <div
          className="font-hanzi text-[80px] sm:text-[104px] leading-[0.95] tracking-tight"
          style={{ fontWeight: 600 }}
        >
          {ex.prompt.hanzi}
        </div>
        <div className="text-sm text-muted-foreground">{ex.prompt.english}</div>
        <button
          type="button"
          onClick={() => speak(ex.prompt.hanzi)}
          aria-label="Listen"
          className="inline-flex items-center gap-2 h-9 px-3 rounded-full border-2 border-border bg-background text-xs font-bold text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5" aria-hidden />
          Listen
        </button>
      </div>

      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground font-bold mb-2 text-center">
        Type the pinyin (no tone marks)
      </div>

      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          value={value}
          disabled={revealed}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder="e.g. anquan"
          className={`flex-1 h-14 px-5 rounded-2xl border-2 text-center text-xl font-extrabold tracking-[0.18em] tabular-nums bg-background focus-visible:outline-none transition-colors ${
            revealed
              ? isRight
                ? "border-jade text-jade-deep"
                : "border-cinnabar text-cinnabar-deep"
              : "border-border focus-visible:border-foreground/50"
          }`}
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={revealed || !value.trim()}
          className={`shrink-0 inline-flex items-center justify-center h-14 px-5 rounded-2xl text-sm font-extrabold ${tint.solid} text-white active:scale-[0.97] disabled:opacity-40 transition-all`}
          style={{ boxShadow: `0 6px 12px -4px ${tint.deep}` }}
        >
          Enter
        </button>
      </div>

      {revealed && !isRight && (
        <div className="mt-3 text-center text-sm text-cinnabar-deep">
          正确：<span className="font-extrabold"><TonedPinyin pinyin={ex.pretty} /></span>{" "}
          <span className="opacity-70">({ex.answer})</span>
        </div>
      )}
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[120] grid place-items-center bg-background/95 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
      {children}
    </div>,
    document.body,
  );
}
