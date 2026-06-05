"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getDeviceId } from "@/lib/device";
import { readPlacement } from "@/lib/placement";
import { todayType, type ChallengeType } from "@/lib/daily-challenge";

const TYPE_OPTIONS: { value: ChallengeType; label: string }[] = [
  { value: "vocab", label: "词义" },
  { value: "reading", label: "句子填空" },
  { value: "writing", label: "拼音" },
  { value: "mixed", label: "综合" },
];

export default function MultiplayerEntry() {
  const router = useRouter();
  const [mode, setMode] = useState<"none" | "host" | "join">("none");
  const [code, setCode] = useState("");
  const [hosting, setHosting] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<ChallengeType>("vocab");

  useEffect(() => {
    setType(todayType());
  }, []);

  const host = async () => {
    setError(null);
    setHosting(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          hostDevice: getDeviceId(),
          level: readPlacement().unlocked,
          type,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
      router.push(`/room/${j.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not host");
    } finally {
      setHosting(false);
    }
  };

  const join = async () => {
    setError(null);
    if (!/^[0-9]{6}$/.test(code)) {
      setError("Enter a 6-digit code.");
      return;
    }
    setJoining(true);
    try {
      const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
      if (res.status === 404) {
        setError("Room not found.");
        return;
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `HTTP ${res.status}`);
      }
      router.push(`/room/${code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not join");
    } finally {
      setJoining(false);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-surface/60 p-5 sm:p-6">
      <div className="flex items-end justify-between flex-wrap gap-2 mb-5">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">
            Multiplayer · 多人
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
            Play with a class or a friend
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setMode((m) => (m === "host" ? "none" : "host"))}
          className={`glass-pill rounded-2xl p-4 text-left ${
            mode === "host" ? "ring-2 ring-breeze/40" : ""
          }`}
        >
          <div className="flex items-center gap-2.5 mb-1">
            <span
              aria-hidden
              className="font-hanzi text-2xl text-breeze-deep leading-none"
              style={{ fontWeight: 700 }}
            >
              主
            </span>
            <span className="font-extrabold tracking-tight text-foreground">
              Host
            </span>
          </div>
          <div className="text-xs text-muted-foreground leading-snug">
            Open a room — 30 players race the same round.
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode((m) => (m === "join" ? "none" : "join"))}
          className={`glass-pill glass-jade rounded-2xl p-4 text-left ${
            mode === "join" ? "ring-2 ring-jade/40" : ""
          }`}
        >
          <div className="flex items-center gap-2.5 mb-1">
            <span
              aria-hidden
              className="font-hanzi text-2xl text-jade-deep leading-none"
              style={{ fontWeight: 700 }}
            >
              入
            </span>
            <span className="font-extrabold tracking-tight text-foreground">
              Join
            </span>
          </div>
          <div className="text-xs text-muted-foreground leading-snug">
            Got a 6-digit code? Punch it in.
          </div>
        </button>
      </div>

      {mode === "host" && (
        <div className="mt-4 rounded-xl bg-background/60 p-4 fade-up">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
            <label className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold">
              Round type · 题型
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={`h-8 px-3 rounded-full text-xs font-extrabold transition-colors ${
                    type === opt.value
                      ? "bg-plum text-white"
                      : "bg-background border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={host}
              disabled={hosting}
              className="glass-pill-filled inline-flex items-center justify-center h-11 px-6 rounded-full text-sm font-extrabold tracking-tight disabled:opacity-50"
            >
              {hosting ? "Creating…" : "Create room →"}
            </button>
            <span className="text-xs text-muted-foreground">
              You&apos;ll get a 6-digit code to share.
            </span>
          </div>
        </div>
      )}

      {mode === "join" && (
        <div className="mt-4 rounded-xl bg-background/60 p-4 fade-up">
          <label className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold block mb-2">
            Room code · 房号
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && code.length === 6) void join();
              }}
              placeholder="000000"
              className="flex-1 font-mono tracking-[0.4em] text-xl px-4 py-2.5 rounded-xl border border-border bg-background focus-visible:outline-none focus-visible:border-foreground/50 text-center tabular-nums"
            />
            <button
              type="button"
              onClick={join}
              disabled={joining || code.length !== 6}
              className="glass-pill glass-jade inline-flex items-center justify-center h-11 px-6 rounded-full text-sm font-extrabold tracking-tight disabled:opacity-40"
            >
              {joining ? "…" : "Join →"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          className="mt-3 rounded-xl border px-3 py-2 text-xs"
          style={{
            color: "var(--cinnabar-deep)",
            borderColor: "color-mix(in oklab, var(--cinnabar) 30%, transparent)",
            background: "color-mix(in oklab, var(--cinnabar) 6%, transparent)",
          }}
        >
          {error}
        </div>
      )}
    </section>
  );
}
