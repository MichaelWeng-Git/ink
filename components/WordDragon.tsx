"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { readPlacement } from "@/lib/placement";
import {
  buildRound,
  nextSeed,
  pickSeedWord,
  type Round,
} from "@/lib/word-dragon";
import type { Word } from "@/lib/curriculum";
import {
  hapticTap,
  hapticSuccess,
  hapticError,
  hapticTriumph,
} from "@/lib/haptic";
import { rateWord, logMistake } from "@/lib/progress";
import { recordPlayCompletion } from "@/lib/game-plays";

/**
 * Word Dragon · 词龙 — continuous-motion Snake with Chinese words as
 * food. THIS IS NOT A GRID GAME. Position is real-valued (vw-like
 * units), the head turns smoothly toward a target heading, and the
 * tail is a sampled trail of past head positions. You steer with a
 * touch joystick (drag anywhere on the play area), or with the
 * arrow / WASD keys on desktop.
 *
 * User feedback that drove this rewrite:
 *   - "我之前说过要全方位的，像贪吃蛇一样可以移动"
 *   - "我不要表格形式，要让它能全方位移动"
 *   - "你现在的移动速度也太快了，做得跟贪吃蛇一样不行吗？"
 *
 * The previous version was 14×11 grid + 4-direction step movement.
 * This version is float coordinates + heading angle + RAF tick. Same
 * word logic underneath (Round / link / options), but the chassis
 * underneath the food is finally a real snake.
 */

// World is rendered into a 100×80 unit viewBox so all positions are
// "in viewport units" — no pixel math, scales to any container.
const W = 100;
// Was H=80 (aspect 5:4, wider than tall). On a phone in portrait the
// stage took only the upper ~1/3 of the screen, the user couldn't
// reach with their thumb — "玩的屏幕只是上面一丢丢". Bumping to 140
// makes it portrait (10:14 ≈ 5:7) which fills the column properly.
// All collision / spawning math uses W and H so they scale with this.
const H = 140;

// Snake physics.
const SPEED_BASE = 14;     // units per second at level 1 — gentle baseline
const SPEED_STEP = 2.4;    // each level adds this much speed (capped). User
                           // said it was "无聊 / boring"; speed ramp gives the
                           // late game proper edge-of-seat tension.
const SPEED_CAP = 30;      // hard ceiling so endless mode doesn't sprint
                           // beyond what the touch input can keep up with
function speedFor(level: number): number {
  return Math.min(SPEED_CAP, SPEED_BASE + (level - 1) * SPEED_STEP);
}
const TURN_RATE = 5;       // rad/sec — how fast the head can swing
const HEAD_R = 2.4;        // head radius (units); food collision = head circle
const FOOD_R = 3.4;        // food chip radius; collision sums radii
const BODY_SAMPLE = 1.6;   // sample a new tail point every N units of travel
const INITIAL_LEN = 6;     // starting tail length (samples)
const GROW_PER_BITE = 8;   // tail samples added per correct food

const STORAGE_BEST = "ink:word-dragon:best";

// `cleared` = the level goal was reached. The dragon pauses, a victory
// chip overlays, and a Continue button advances to the next level.
type Status = "ready" | "playing" | "ended" | "cleared";
type EndReason = "wrong" | "wall" | "self" | "deadend" | null;

// Level structure — user wanted "至少得吃 5 个，然后设计点关卡":
//   1: eat 5 to clear
//   2: eat 8
//   3: eat 12
//   4: eat 16
//   5+: endless (every 5 in chain levels up automatically)
// On clear, the dragon pauses for a victory beat, then the user can
// tap Continue → next level with a fresh board (cleared body, harder
// HSK after L3). On level 5 the structure relaxes into endless mode
// — same vibe as classic Snake but with the runway warmed up first.
const LEVEL_GOALS = [5, 8, 12, 16];
function goalForLevel(level: number): number | null {
  if (level <= 0) return LEVEL_GOALS[0];
  if (level > LEVEL_GOALS.length) return null; // endless
  return LEVEL_GOALS[level - 1];
}
type Pt = { x: number; y: number };
type Food = Pt & { word: Word };

function startBody(): Pt[] {
  const cx = W / 4;
  const cy = H / 2;
  const arr: Pt[] = [];
  for (let i = 0; i < INITIAL_LEN; i++) arr.push({ x: cx - i * BODY_SAMPLE, y: cy });
  return arr;
}

function distSq(a: Pt, b: Pt): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

// Shortest angular delta (wraps around ±π)
function angleDelta(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

export default function WordDragon() {
  const [hsk, setHsk] = useState(1);
  const [round, setRound] = useState<Round | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [chain, setChain] = useState<Word[]>([]);
  const [status, setStatus] = useState<Status>("ready");
  const [endReason, setEndReason] = useState<EndReason>(null);
  const [best, setBest] = useState(0);
  // Level system — see LEVEL_GOALS above. `level` starts at 1, `cleared`
  // tracks how many correct eats THIS level. Resets to 0 each new level.
  const [level, setLevel] = useState(1);
  const [cleared, setCleared] = useState(0);
  // Mirror in ref for the RAF loop to read without a stale closure.
  const levelRef = useRef(1);
  const clearedRef = useRef(0);
  useEffect(() => { levelRef.current = level; }, [level]);
  useEffect(() => { clearedRef.current = cleared; }, [cleared]);
  // Eat-burst — a tiny expanding ring at the head when a correct word
  // is eaten. Pure juice, makes the eat feel rewarding instead of
  // silent. Keyed by `id` so React remounts the burst for each eat and
  // the CSS animation restarts.
  const [burst, setBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  // Body samples in state so React can render them; the live head is
  // tracked in refs (60fps writes would tank React if we used state).
  const [body, setBody] = useState<Pt[]>(startBody);

  // Play-completion coin reward — credited the first time the round
  // truly ends (any "ended" reason OR a "cleared" level). Without
  // this guard the wallet got hit every render after status flipped.
  // Per-session ref so a new round can earn again on next end.
  const completedRewardRef = useRef(false);
  useEffect(() => {
    if ((status === "ended" || status === "cleared") && !completedRewardRef.current) {
      completedRewardRef.current = true;
      recordPlayCompletion("word-dragon");
    }
    if (status === "ready") {
      completedRewardRef.current = false;
    }
  }, [status]);

  // Live physics — written every frame, never via setState.
  const headRef = useRef<Pt>({ x: W / 4 + (INITIAL_LEN - 1) * BODY_SAMPLE, y: H / 2 });
  const headingRef = useRef<number>(0);          // current heading angle (rad)
  const targetHeadingRef = useRef<number>(0);    // where the user wants to go
  const distSinceSampleRef = useRef<number>(0);  // for tail sampling
  const growthRef = useRef<number>(0);           // queued tail growth
  // Mirror of state inside the RAF loop. State is consumed every frame
  // so reads must be cheap and synchronous — refs avoid React's stale-
  // closure trap.
  const bodyRef = useRef<Pt[]>(body);
  const foodsRef = useRef<Food[]>(foods);
  const roundRef = useRef<Round | null>(round);
  const chainRef = useRef<Word[]>(chain);
  const statusRef = useRef<Status>(status);
  useEffect(() => { bodyRef.current = body; }, [body]);
  useEffect(() => { foodsRef.current = foods; }, [foods]);
  useEffect(() => { roundRef.current = round; }, [round]);
  useEffect(() => { chainRef.current = chain; }, [chain]);
  useEffect(() => { statusRef.current = status; }, [status]);

  // Best
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BEST);
      if (raw) setBest(Math.max(0, parseInt(raw, 10) || 0));
    } catch {}
  }, []);
  const score = Math.max(0, chain.length - 1);
  useEffect(() => {
    if (score > best) {
      setBest(score);
      try { localStorage.setItem(STORAGE_BEST, String(score)); } catch {}
    }
  }, [score, best]);

  // Spawn foods at random positions clear of the current snake. Float
  // positions, not grid cells, so the layout never feels like a board.
  const placeFoods = useCallback((options: Word[], snakeBody: Pt[], head: Pt) => {
    const placed: Food[] = [];
    let safety = 0;
    while (placed.length < options.length && safety < 400) {
      safety++;
      const x = FOOD_R + Math.random() * (W - 2 * FOOD_R);
      const y = FOOD_R + Math.random() * (H - 2 * FOOD_R);
      const candidate = { x, y };
      // Reject if too close to head or any body sample
      const minBody = HEAD_R + FOOD_R + 2;
      if (distSq(candidate, head) < minBody * minBody) continue;
      let bad = false;
      for (const seg of snakeBody) {
        if (distSq(candidate, seg) < minBody * minBody) { bad = true; break; }
      }
      if (bad) continue;
      // Reject if too close to other placed foods
      const minFood = FOOD_R * 2 + 4;
      let crowded = false;
      for (const f of placed) {
        if (distSq(candidate, f) < minFood * minFood) { crowded = true; break; }
      }
      if (crowded) continue;
      placed.push({ x, y, word: options[placed.length] });
    }
    setFoods(placed);
  }, []);

  // Reset a round — pick a seed word that actually has follow-ups, then
  // build the round + spawn foods. Retries on tight HSK levels.
  //
  // `keepLevel = true` leaves `level` alone (used by Continue after
  // clearing a level). The default false fully restarts: level → 1,
  // cleared → 0, chain → empty. New Game button calls reset(false).
  const reset = useCallback((keepLevel = false) => {
    const placement = readPlacement().unlocked;
    setHsk(placement);
    const insertLevel = Math.min(placement, 9);

    let seedWord: Word | null = null;
    let r: Round | null = null;
    for (let attempt = 0; attempt < 20; attempt++) {
      const seed = nextSeed();
      seedWord = pickSeedWord(insertLevel, seed);
      if (!seedWord) continue;
      r = buildRound(seedWord, insertLevel, nextSeed());
      if (r) break;
    }
    if (!seedWord || !r) {
      for (let attempt = 0; attempt < 20; attempt++) {
        const seed = nextSeed();
        seedWord = pickSeedWord(1, seed);
        if (!seedWord) continue;
        r = buildRound(seedWord, 1, nextSeed());
        if (r) break;
      }
    }
    if (!seedWord || !r) return;

    const startB = startBody();
    headRef.current = { x: startB[0].x, y: startB[0].y };
    headingRef.current = 0;
    targetHeadingRef.current = 0;
    distSinceSampleRef.current = 0;
    growthRef.current = 0;
    bodyRef.current = startB;
    setBody(startB);
    setChain([seedWord]);
    setStatus("ready");
    setEndReason(null);
    setRound(r);
    placeFoods(r.options, startB, headRef.current);
    // Reset level progress unless the caller asked to keep level
    // (Continue between levels). Also sync the refs so the RAF loop
    // sees the new values immediately instead of waiting for the
    // effect to flush.
    if (!keepLevel) {
      setLevel(1);
      levelRef.current = 1;
    }
    setCleared(0);
    clearedRef.current = 0;
  }, [placeFoods]);

  // Continue to the next level after a "cleared" beat. Increments
  // level, resets cleared + the board state via reset(keepLevel=true).
  const nextLevel = useCallback(() => {
    const nextL = levelRef.current + 1;
    setLevel(nextL);
    levelRef.current = nextL;
    reset(true);
  }, [reset]);

  useEffect(() => { reset(); }, [reset]);

  // --- Input ---------------------------------------------------------
  // Keyboard: snap target heading to a cardinal/diagonal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      let dx = 0, dy = 0;
      if (k === "arrowup"    || k === "w") dy = -1;
      if (k === "arrowdown"  || k === "s") dy =  1;
      if (k === "arrowleft"  || k === "a") dx = -1;
      if (k === "arrowright" || k === "d") dx =  1;
      if (dx === 0 && dy === 0) return;
      e.preventDefault();
      targetHeadingRef.current = Math.atan2(dy, dx);
      if (statusRef.current === "ready") setStatus("playing");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Touch joystick — drag anywhere on the play surface, the head
  // turns toward the finger. Works on mouse drag too.
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointerActiveRef = useRef(false);
  const onPointerDown = (e: React.PointerEvent) => {
    pointerActiveRef.current = true;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    aimAt(e.clientX, e.clientY);
    if (statusRef.current === "ready") setStatus("playing");
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointerActiveRef.current) return;
    aimAt(e.clientX, e.clientY);
  };
  const onPointerUp = () => {
    pointerActiveRef.current = false;
  };
  function aimAt(clientX: number, clientY: number) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Convert pointer → world coords
    const wx = ((clientX - rect.left) / rect.width) * W;
    const wy = ((clientY - rect.top) / rect.height) * H;
    const head = headRef.current;
    const angle = Math.atan2(wy - head.y, wx - head.x);
    targetHeadingRef.current = angle;
  }

  // --- RAF physics loop ---------------------------------------------
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let frameDist = 0; // for batching body updates

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (statusRef.current !== "playing") return;

      // Smoothly turn heading toward target
      const cur = headingRef.current;
      const tgt = targetHeadingRef.current;
      const d = angleDelta(cur, tgt);
      const maxStep = TURN_RATE * dt;
      const newHeading = Math.abs(d) <= maxStep ? tgt : cur + Math.sign(d) * maxStep;
      headingRef.current = newHeading;

      // Advance head — `delta` not `step` because the outer function is
      // also called `step` (the RAF tick). Variable shadowing here would
      // crash the build with "used before declaration" because RAF's
      // `step` is the const we're inside of.
      const delta = speedFor(levelRef.current) * dt;
      const head = headRef.current;
      const nx = head.x + Math.cos(newHeading) * delta;
      const ny = head.y + Math.sin(newHeading) * delta;

      // Wall collision (small forgiveness margin, ~half head radius)
      const margin = HEAD_R * 0.5;
      if (nx < margin || nx > W - margin || ny < margin || ny > H - margin) {
        hapticError();
        setEndReason("wall");
        setStatus("ended");
        return;
      }

      headRef.current = { x: nx, y: ny };
      distSinceSampleRef.current += delta;
      frameDist += delta;

      // Self collision — skip the first few samples (own neck) to avoid
      // false-positives from the sampling distance.
      const bodyArr = bodyRef.current;
      const minSelf = HEAD_R * 0.8;
      const minSelfSq = minSelf * minSelf;
      for (let i = 6; i < bodyArr.length; i++) {
        if (distSq({ x: nx, y: ny }, bodyArr[i]) < minSelfSq) {
          hapticError();
          setEndReason("self");
          setStatus("ended");
          return;
        }
      }

      // Food collision
      const foodArr = foodsRef.current;
      const round = roundRef.current;
      if (round) {
        const reach = (HEAD_R + FOOD_R) * (HEAD_R + FOOD_R);
        let hitIdx = -1;
        for (let i = 0; i < foodArr.length; i++) {
          if (distSq({ x: nx, y: ny }, foodArr[i]) < reach) { hitIdx = i; break; }
        }
        if (hitIdx >= 0) {
          const food = foodArr[hitIdx];
          const link = round.link;
          if (food.word.hanzi.startsWith(link)) {
            rateWord(food.word.hanzi, "good");
            const newChain = [...chainRef.current, food.word];
            const milestone = newChain.length > 1 && (newChain.length - 1) % 5 === 0;
            if (milestone) hapticTriumph();
            else hapticSuccess();
            growthRef.current += GROW_PER_BITE;
            setChain(newChain);
            // Fire a burst at the eat position — pure visual juice.
            // Using a monotonically-increasing id keyed off Date.now()
            // so even rapid back-to-back eats restart the animation.
            setBurst({ id: Date.now(), x: foodArr[hitIdx].x, y: foodArr[hitIdx].y });
            // Level progress — increment cleared, check goal. The goal
            // for the current level comes from LEVEL_GOALS; once
            // levels run out (5+) the game is endless and goalForLevel
            // returns null, skipping the cleared branch entirely.
            const nextCleared = clearedRef.current + 1;
            setCleared(nextCleared);
            clearedRef.current = nextCleared;
            const goal = goalForLevel(levelRef.current);
            if (goal !== null && nextCleared >= goal) {
              hapticTriumph();
              setStatus("cleared");
              return;
            }
            const nextRound = buildRound(food.word, hsk, nextSeed());
            if (!nextRound) {
              setEndReason("deadend");
              setStatus("ended");
              return;
            }
            setRound(nextRound);
            placeFoods(nextRound.options, bodyArr, { x: nx, y: ny });
          } else {
            hapticError();
            logMistake(food.word.hanzi);
            setChain((c) => [...c, food.word]);
            setEndReason("wrong");
            setStatus("ended");
            return;
          }
        }
      }

      // Sample tail when we've moved enough. Coalesce body state writes
      // so we're not setStateing every RAF — one update every ~33ms is
      // plenty for rendering smoothness because each segment also has a
      // CSS transition that interpolates the gap.
      if (distSinceSampleRef.current >= BODY_SAMPLE) {
        distSinceSampleRef.current = 0;
        const arr = bodyRef.current.slice();
        arr.unshift({ x: nx, y: ny });
        if (growthRef.current > 0) growthRef.current--;
        else arr.pop();
        bodyRef.current = arr;
      }
      if (frameDist > 0.6) {
        frameDist = 0;
        setBody(bodyRef.current);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [hsk, placeFoods]);

  const link = round?.link ?? "";

  return (
    <div className="space-y-3 select-none">
      {/* HUD */}
      <div className="flex items-center gap-2 flex-wrap px-1">
        {/* Level + goal progress — the new headline chip. User wanted
            structure: "你至少得吃 5 个，然后设计点关卡". Endless mode
            (level > LEVEL_GOALS.length) drops the goal denominator and
            just shows "Endless · N". */}
        {(() => {
          const goal = goalForLevel(level);
          const endless = goal === null;
          return (
            <span
              key={`lv-${level}-${cleared}`}
              className="spring inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-white text-[11px] font-extrabold tabular-nums"
              style={{
                background: "var(--apricot-deep)",
                boxShadow: "0 5px 9px -3px var(--apricot-deep)",
              }}
            >
              <span className="opacity-85">Lv</span>
              <span className="text-base leading-none">{level}</span>
              <span className="opacity-70">·</span>
              {endless ? (
                <span className="opacity-85">Endless {cleared}</span>
              ) : (
                <span>{cleared}/{goal}</span>
              )}
            </span>
          );
        })()}
        <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-surface card-float text-[11px] font-extrabold tabular-nums">
          <span className="text-muted-foreground">HSK</span>
          <span>{hsk}</span>
        </span>
        {best > 0 && (
          <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-surface card-float text-[11px] font-extrabold tabular-nums">
            <span className="text-muted-foreground">BEST</span>
            <span style={{ color: "var(--apricot-deep)" }}>{best}</span>
          </span>
        )}
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => { hapticTap(); reset(); }}
          className="press glass-pill rounded-full h-8 px-3 text-[11px] font-extrabold tracking-tight"
        >
          ↻ New game
        </button>
      </div>

      {/* Prompt strip — what to eat next */}
      <div
        className="rounded-2xl px-4 py-3 flex items-center gap-3 text-white"
        style={{
          background: "linear-gradient(135deg, var(--breeze-deep) 0%, var(--breeze) 100%)",
          boxShadow: "0 5px 9px -3px color-mix(in oklab, var(--breeze-deep) 70%, black)",
        }}
      >
        {/* Just the link character. "Eat / Word starting with" eyebrow
            stripped per user — only the title (the hanzi to chase)
            stays. The big chip IS the prompt. */}
        <div className="flex-1 text-sm font-bold leading-snug">
          {link ? (
            <span
              className="font-hanzi text-3xl align-middle"
              style={{
                fontWeight: 800,
                textShadow: "0 1px 0 rgba(0,0,0,0.2)",
                background: "rgba(255,255,255,0.18)",
                padding: "2px 12px",
                borderRadius: 10,
                display: "inline-block",
                lineHeight: 1.1,
              }}
            >
              {link}
            </span>
          ) : null}
        </div>
      </div>

      {/* Play stage — float-coord world rendered into a fixed aspect
          ratio box. NO GRID LINES — solid colour with a faint vignette,
          so it reads as a pond / canvas, not a chessboard. */}
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative w-full rounded-3xl overflow-hidden touch-none"
        style={{
          aspectRatio: `${W} / ${H}`,
          background:
            "radial-gradient(ellipse at 50% 40%, color-mix(in oklab, var(--breeze) 18%, var(--surface)) 0%, var(--surface) 75%)",
          border: "1px solid var(--border)",
          boxShadow: "inset 0 0 60px rgba(13,17,36,0.06), 0 6px 12px -4px var(--border)",
          cursor: status === "playing" ? "crosshair" : "pointer",
        }}
      >
        {/* SVG world — all positions in W×H units, scales with container */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          aria-hidden
          style={{ display: "block" }}
        >
          {/* Snake body — render tail-to-head so head sits on top */}
          {body.slice().reverse().map((p, i) => {
            const total = body.length;
            const idxFromHead = total - 1 - i;
            // Taper from head (full) to tail (60%)
            const t = idxFromHead / Math.max(1, total - 1);
            const r = HEAD_R * (1 - t * 0.4);
            return (
              <circle
                key={`b-${i}`}
                cx={p.x}
                cy={p.y}
                r={r}
                fill={idxFromHead === 0 ? "var(--cinnabar)" : "var(--plum)"}
                stroke={idxFromHead === 0 ? "var(--cinnabar-deep)" : "var(--plum-deep)"}
                strokeWidth={0.3}
                style={{
                  transition: "cx 100ms linear, cy 100ms linear",
                  filter: idxFromHead === 0
                    ? "drop-shadow(0 0 1.6px color-mix(in oklab, var(--cinnabar) 70%, transparent))"
                    : undefined,
                }}
              />
            );
          })}

          {/* Foods — circle with hanzi text inside */}
          {foods.map((f, i) => {
            const n = f.word.hanzi.length;
            const fs = n === 1 ? 3.6 : n === 2 ? 2.4 : 1.9;
            return (
              <g key={`f-${i}-${f.word.hanzi}`} className="wd-food-pop">
                <circle
                  cx={f.x}
                  cy={f.y}
                  r={FOOD_R}
                  fill="var(--apricot)"
                  stroke="var(--apricot-deep)"
                  strokeWidth={0.5}
                />
                <text
                  x={f.x}
                  y={f.y + fs * 0.35}
                  textAnchor="middle"
                  fontSize={fs}
                  fontWeight={800}
                  fill="white"
                  fontFamily="var(--font-hanzi-sans), 'PingFang SC', sans-serif"
                  style={{ filter: "drop-shadow(0 0.2px 0 rgba(0,0,0,0.25))" }}
                >
                  {f.word.hanzi}
                </text>
              </g>
            );
          })}
          {/* Eat-burst — expanding ring + soft fill flash where the
              food was. CSS keyframe handles the fade + grow; the
              `key` prop restarts the animation on every new eat. */}
          {burst && (
            <g key={burst.id} className="rumble-burst" pointerEvents="none">
              <circle
                cx={burst.x}
                cy={burst.y}
                r={0.1}
                fill="none"
                stroke="var(--apricot)"
                strokeWidth={0.6}
                style={{ animation: "wd-burst-ring 540ms ease-out forwards" }}
              />
              <circle
                cx={burst.x}
                cy={burst.y}
                r={2.4}
                fill="var(--apricot)"
                style={{ animation: "wd-burst-fill 360ms ease-out forwards" }}
              />
            </g>
          )}
        </svg>
        <style jsx>{`
          @keyframes wd-burst-ring {
            0%   { r: 0.5; opacity: 0.95; stroke-width: 0.8; }
            100% { r: 7;   opacity: 0;    stroke-width: 0.15; }
          }
          @keyframes wd-burst-fill {
            0%   { r: 3;   opacity: 0.7; }
            100% { r: 0.2; opacity: 0;   }
          }
        `}</style>

        {/* No ready-overlay text — first pointer-down kicks off play.
            User asked for no instructional subtitles. */}

        {/* Level cleared overlay — celebrates the player passing a
            goal. Continue advances level + clears the board; Exit
            bails to /game. Without this beat the user just kept
            playing with no acknowledgement (and earlier perceived a
            single eat as "通关"). */}
        {status === "cleared" && (
          <div
            className="absolute inset-0 grid place-items-center fade-in"
            style={{ background: "color-mix(in oklab, var(--background) 55%, transparent)", backdropFilter: "blur(2px)" }}
          >
            <div
              className="spring rounded-3xl bg-surface px-5 py-5 max-w-sm w-[88%] text-center"
              style={{ boxShadow: "0 12px 30px -10px rgba(0,0,0,0.3)", border: "1px solid var(--apricot)" }}
            >
              <div className="text-[10px] uppercase tracking-[0.28em] font-extrabold mb-1" style={{ color: "var(--apricot-deep)" }}>
                Level {level} cleared
              </div>
              <div className="font-hanzi text-5xl mb-2" style={{ fontWeight: 700, color: "var(--apricot-deep)" }}>
                过
              </div>
              <p className="text-sm text-foreground/75 mb-4">
                {goalForLevel(level + 1) === null
                  ? "Next: endless mode — keep going as long as you can."
                  : `Next: eat ${goalForLevel(level + 1)} to clear Level ${level + 1}.`}
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => { hapticTap(); nextLevel(); }}
                  className="press inline-flex items-center justify-center h-10 px-5 rounded-full text-white text-sm font-extrabold tracking-tight"
                  style={{ background: "var(--apricot-deep)", boxShadow: "0 5px 9px -3px var(--apricot-deep)" }}
                >
                  Continue →
                </button>
                <Link
                  href="/game"
                  className="press inline-flex items-center justify-center h-10 px-4 rounded-full text-foreground text-sm font-bold border-2 border-border hover:bg-muted/40 transition-colors"
                >
                  Exit
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* End overlay */}
        {status === "ended" && (
          <div
            className="absolute inset-0 grid place-items-center fade-in"
            style={{ background: "color-mix(in oklab, var(--background) 60%, transparent)", backdropFilter: "blur(2px)" }}
          >
            <div
              className="rounded-3xl bg-surface px-5 py-5 max-w-sm w-[88%] text-center"
              style={{ boxShadow: "0 12px 30px -10px rgba(0,0,0,0.3)", border: "1px solid var(--border)" }}
            >
              <div className="text-[10px] uppercase tracking-[0.28em] text-apricot-deep font-extrabold mb-1">
                龙到尽头
              </div>
              <div className="text-2xl font-extrabold tracking-tight mb-1">
                Chain of {score}
              </div>
              <p className="text-xs text-foreground/70 mb-3 italic">
                {endReason === "wall" && "You hit the edge."}
                {endReason === "self" && "You crossed your own tail."}
                {endReason === "wrong" && `走错了 · "${chain[chain.length - 1]?.hanzi ?? ""}" didn't start with ${link}.`}
                {endReason === "deadend" && "No word in the deck chains from here."}
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => { hapticTap(); reset(); }}
                  className="press inline-flex items-center justify-center h-10 px-5 rounded-full text-white text-sm font-extrabold tracking-tight"
                  style={{ background: "var(--breeze)", boxShadow: "0 5px 9px -3px var(--breeze-deep)" }}
                >
                  Play again →
                </button>
                <Link
                  href="/game"
                  className="press inline-flex items-center justify-center h-10 px-4 rounded-full text-foreground text-sm font-bold border-2 border-border hover:bg-muted/40 transition-colors"
                >
                  Exit
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Learning surface — the words eaten this run */}
      {chain.length > 1 && (
        <div
          className="rounded-2xl bg-surface"
          style={{
            border: "1px solid var(--border)",
            boxShadow: "0 4px 6px -2px var(--border)",
          }}
        >
          <div
            className="px-4 py-2.5 flex items-center gap-2"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            <span
              aria-hidden
              className="inline-block w-1.5 h-1.5 rounded-full"
              style={{ background: "var(--plum)" }}
            />
            <div className="text-[10px] uppercase tracking-[0.32em] font-extrabold text-muted-foreground">
              刚学的词 · Just learned ({chain.length - 1})
            </div>
          </div>
          <div className="max-h-44 overflow-y-auto divide-y divide-border">
            {chain.slice(1).reverse().map((w, i) => (
              <div key={`${w.hanzi}-${i}`} className="px-4 py-2 flex items-baseline gap-3">
                <span
                  className="font-hanzi text-lg text-foreground shrink-0"
                  style={{ fontWeight: 700, minWidth: 48 }}
                >
                  {w.hanzi}
                </span>
                <span className="text-xs font-bold text-foreground/70 tabular-nums shrink-0">
                  {w.pinyin}
                </span>
                <span className="text-[11px] text-foreground/70 truncate flex-1 text-right">
                  {w.english}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Foot hint removed — user "尽量把所有的简介都去掉". */}

      <style>{`
        @keyframes wd-food-pop {
          0% { opacity: 0; transform-origin: center; transform: scale(0.5); }
          70% { opacity: 1; transform: scale(1.08); }
          100% { transform: scale(1); }
        }
        .wd-food-pop { animation: wd-food-pop 280ms cubic-bezier(0.2,1.4,0.3,1) both; transform-box: fill-box; transform-origin: center; }
      `}</style>
    </div>
  );
}
