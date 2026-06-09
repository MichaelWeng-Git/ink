"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import Sheet from "@/components/ui/Sheet";
import ConfettiBurst from "@/components/ConfettiBurst";
import {
  ENEMIES,
  ENEMY_DEFEAT_REWARD,
  GRID_COLS,
  GRID_ROWS,
  MISSIONS,
  PLAYER_MAX_HP,
  POWERUP_COST,
  ROLE_LABEL,
  STARTING_COINS,
  accentVars,
  buildGrid,
  coinsEarned,
  comboMultiplier,
  defuseGrid,
  evaluate,
  findHintIdx,
  isAdjacent,
  playerHpLoss,
  roleColor,
  shuffle,
  type Enemy,
  type Mission,
  type Role,
  type Verdict,
  type Word,
} from "@/lib/ink-rumble";
import { hapticTap, hapticSuccess, hapticTriumph, hapticError } from "@/lib/haptic";
import { soundCorrect, soundCombo, soundComplete, soundWrong } from "@/lib/sound";
import {
  highestUnlocked,
  markCleared,
  subscribe as subscribeRumbleProgress,
} from "@/lib/ink-rumble-progress";
import { EnemyMonster, EnemyMonsterLarge } from "@/components/InkRumbleMonsters";

/**
 * Ink Rumble — rewritten to match Ratio Rumble's actual screen layout
 * + actually-working drag-to-connect.
 *
 * Layout (matches the Ratio Rumble screenshot):
 *
 *   ┌──────────────────────────────────────────────────────────┐
 *   │ [you] ▰▰▰▰▰▰▰▰  ⬛LVL 1⬛  ▰▰▰▰▰▰ [enemy]                │  Top VS bar
 *   ├──────────────────────────────────────────────────────────┤
 *   │ ┌─Recipe─┐                                                │
 *   │ │主 动 宾│   ┌──────────────────────────────────┐         │
 *   │ │chips   │   │                                  │         │
 *   │ └────────┘   │   B I G   W O R D   G R I D     │         │
 *   │ ┌─Cauldron─┐ │   with SVG connection lines     │         │
 *   │ │ 我喜欢   │ │   between chained tiles         │         │
 *   │ │ 苹果     │ │                                  │         │
 *   │ └──────────┘ └──────────────────────────────────┘         │
 *   ├──────────────────────────────────────────────────────────┤
 *   │ 金10 [Shuffle Free][Hint Free][+Dmg 2][+HP 2][Defuse 4][⚔]│  Action bar
 *   └──────────────────────────────────────────────────────────┘
 *
 * On mobile (<sm) the left column collapses: Recipe becomes a single
 * horizontal chip row above the grid, Cauldron becomes a one-line
 * preview below the grid.
 *
 * Drag mechanic fix:
 *   - Old code called setPointerCapture on the pressed tile, which
 *     hijacked all subsequent pointer events to that one button —
 *     so dragging never extended the chain.
 *   - New code uses a WINDOW-level pointermove listener while
 *     dragging + document.elementFromPoint() to find the cell
 *     currently under the pointer. Works on iOS Safari, Android,
 *     desktop mouse.
 *
 * Visible connection lines:
 *   - SVG overlay inside the grid, with viewBox = (cols × rows),
 *     preserveAspectRatio="none", vector-effect="non-scaling-stroke".
 *     A <line> is drawn between every consecutive pair in the chain.
 */

type Phase = "intro" | "battle" | "between" | "victory" | "defeat";

export default function InkRumble() {
  const [phase, setPhase] = useState<Phase>("intro");

  // ─── Run state ──────────────────────────────────────────────────
  const [enemyIdx, setEnemyIdx] = useState(0);
  const enemy: Enemy = ENEMIES[enemyIdx];
  const [enemyHp, setEnemyHp] = useState(enemy.maxHp);
  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [coins, setCoins] = useState(STARTING_COINS);
  const [missionRotation, setMissionRotation] = useState(0);
  const [damageBuff, setDamageBuff] = useState(false);

  const mission: Mission = useMemo(() => {
    const id = enemy.missions[missionRotation % enemy.missions.length];
    return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];
  }, [enemy, missionRotation]);

  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [totalDamage, setTotalDamage] = useState(0);

  // ─── Grid + chain ───────────────────────────────────────────────
  const [grid, setGrid] = useState<(Word | null)[]>([]);
  const [chain, setChain] = useState<number[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [hintIdx, setHintIdx] = useState<number | null>(null);

  // Keep latest chain/grid in refs so the global pointermove listener
  // (which captures them in closure) always sees current values.
  const chainRef = useRef(chain);
  const gridStateRef = useRef(grid);
  useEffect(() => { chainRef.current = chain; }, [chain]);
  useEffect(() => { gridStateRef.current = grid; }, [grid]);

  const sentence: Word[] = useMemo(
    () => chain.map((i) => grid[i]).filter((w): w is Word => w !== null),
    [chain, grid],
  );

  // ─── Animation state ────────────────────────────────────────────
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [verdictKey, setVerdictKey] = useState(0);
  const [enemyShake, setEnemyShake] = useState(false);
  const [playerShake, setPlayerShake] = useState(false);
  const [quitOpen, setQuitOpen] = useState(false);

  useEffect(() => {
    if (phase !== "battle") return;
    setGrid(buildGrid(mission));
    setChain([]);
    setHintIdx(null);
  }, [mission, phase]);

  const preview = useMemo(
    () => evaluate(sentence, mission, 0),
    [sentence, mission],
  );

  // ─── Chain logic ────────────────────────────────────────────────
  // Pure function that computes the next chain given an attempted
  // extension. Returns null if the move is invalid (so caller doesn't
  // update state at all).
  //
  // Rules:
  //   - null cell (consumed)        → reject
  //   - DECOY tile                  → reject (per user "中文按钮这个
  //                                   都能点击啊？这不应该")
  //   - empty chain                 → start at idx
  //   - same tile (re-touch last)   → reject (handled separately
  //                                   in onTileDown as undo-last)
  //   - second-to-last tile         → backtrack (drag rewind)
  //   - already in chain elsewhere  → reject
  //   - non-adjacent to last        → reject
  //   - adjacent + valid            → extend
  const computeNextChain = useCallback(
    (idx: number, prev: number[], g: (Word | null)[]): number[] | null => {
      if (idx < 0) return null;
      const tile = g[idx];
      if (tile == null) return null;
      if (tile.role === "decoy") return null;
      if (prev.length === 0) return [idx];
      const last = prev[prev.length - 1];
      if (idx === last) return null;
      if (prev.length >= 2 && idx === prev[prev.length - 2]) {
        return prev.slice(0, -1);
      }
      if (prev.includes(idx)) return null;
      if (!isAdjacent(idx, last)) return null;
      return [...prev, idx];
    },
    [],
  );

  const tryExtend = useCallback(
    (idx: number) => {
      const next = computeNextChain(idx, chainRef.current, gridStateRef.current);
      if (next === null) return;
      setChain(next);
      setHintIdx(null);
    },
    [computeNextChain],
  );

  // Press handler — supports BOTH tap-tap-tap AND drag.
  //
  // Decision tree on press:
  //   1. Empty chain          → start chain at this tile
  //   2. Already-in-chain tap → rewind chain to that tile
  //   3. Tap adjacent to last → EXTEND chain (the tap-to-chain path)
  //   4. Tap non-adjacent     → start a fresh chain at this tile
  //
  // (3) is what the user reported missing: "我点一个再点下一个就断开了"
  // — two adjacent taps weren't being treated as a chain extension.
  //
  // Listeners are attached synchronously so a fast iOS drag never
  // misses a frame waiting for React to schedule an effect.
  const onTileDown = (idx: number) => {
    const tile = grid[idx];
    if (tile == null) return;
    // Decoys are non-interactive. User: "中文按钮这个都能点击啊？
    // 这不应该" — decoy tiles shouldn't even start a chain. Give a
    // dismissive error haptic and bail.
    if (tile.role === "decoy") {
      hapticError();
      return;
    }
    hapticTap();
    setIsDragging(true);

    const cur = chainRef.current;
    if (cur.length === 0) {
      setChain([idx]);
      setHintIdx(null);
    } else if (cur.includes(idx)) {
      // Tap on the LAST chained tile = UNDO last (remove it). User
      // complained the chain "couldn't be cancelled" — tapping the
      // tile you just placed now backs it out.
      // Tap on an earlier chained tile = rewind to just BEFORE it
      // (so re-tap the same tile undoes that too).
      const cut = cur.indexOf(idx);
      setChain(cur.slice(0, cut));
    } else if (isAdjacent(idx, cur[cur.length - 1])) {
      setChain([...cur, idx]);
      setHintIdx(null);
    } else {
      setChain([idx]);
      setHintIdx(null);
    }

    const move = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const cell = el?.closest("[data-cell]") as HTMLElement | null;
      if (!cell) return;
      const ni = Number(cell.dataset.cell);
      if (Number.isFinite(ni)) tryExtend(ni);
    };
    const stop = () => {
      setIsDragging(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  };

  const onClearChain = () => {
    hapticTap();
    setChain([]);
  };

  // ─── Power-ups ──────────────────────────────────────────────────
  const tryBuy = (cost: number): boolean => {
    if (coins < cost) { hapticError(); return false; }
    setCoins((c) => c - cost);
    hapticTap();
    return true;
  };

  const onShuffle = () => {
    hapticTap();
    setGrid((g) => {
      const cells = g.filter((c) => c !== null) as Word[];
      const shuffled = shuffle(cells);
      let p = 0;
      return g.map((c) => (c === null ? null : shuffled[p++]));
    });
    setChain([]);
    setHintIdx(null);
  };

  const onHint = () => {
    const idx = findHintIdx(grid, mission, chain);
    if (idx === null) { hapticError(); return; }
    hapticTap();
    setHintIdx(idx);
    window.setTimeout(() => setHintIdx((i) => (i === idx ? null : i)), 2000);
  };

  const onBuyDamage = () => { if (tryBuy(POWERUP_COST.damage)) setDamageBuff(true); };
  const onBuyHeal = () => { if (tryBuy(POWERUP_COST.heal)) setPlayerHp((hp) => Math.min(PLAYER_MAX_HP, hp + 15)); };
  const onBuyDefuse = () => {
    if (!tryBuy(POWERUP_COST.defuse)) return;
    setGrid((g) => defuseGrid(g));
    setChain((prev) => {
      const out: number[] = [];
      for (const idx of prev) {
        if (grid[idx] && grid[idx]!.role !== "decoy") out.push(idx);
        else break;
      }
      return out;
    });
  };

  // ─── Attack ─────────────────────────────────────────────────────
  const canAttack = preview.recipeComplete;

  const onAttack = () => {
    if (sentence.length === 0) return;
    const v = evaluate(sentence, mission, combo);
    let damage = v.damage;
    if (damageBuff) { damage = Math.round(damage * 1.5); setDamageBuff(false); }
    const vFinal: Verdict = { ...v, damage };
    setVerdict(vFinal);
    setVerdictKey((k) => k + 1);

    if (vFinal.goodHit && vFinal.damage > 0) {
      hapticSuccess();
      if (combo >= 2) soundCombo();
      else soundCorrect();
      setCombo((c) => { const nc = c + 1; setBestCombo((b) => Math.max(b, nc)); return nc; });
    } else if (vFinal.damage > 0) {
      hapticTap(); soundCorrect();
    } else {
      hapticError(); soundWrong(); setCombo(0);
    }

    if (vFinal.damage > 0) {
      setTotalDamage((d) => d + vFinal.damage);
      setEnemyShake(true);
      window.setTimeout(() => setEnemyShake(false), 400);
    }
    const hpLoss = playerHpLoss(vFinal);
    if (hpLoss > 0) {
      setPlayerShake(true);
      window.setTimeout(() => setPlayerShake(false), 400);
    }
    const earned = coinsEarned(vFinal);
    if (earned > 0) setCoins((c) => c + earned);

    const consumed = new Set(chain);

    window.setTimeout(() => {
      const nextEnemy = Math.max(0, enemyHp - vFinal.damage);
      const nextPlayer = Math.max(0, playerHp - hpLoss);
      setEnemyHp(nextEnemy);
      setPlayerHp(nextPlayer);
      if (nextPlayer <= 0) { hapticError(); setPhase("defeat"); }
      else if (nextEnemy <= 0) {
        hapticTriumph(); soundComplete();
        // Persist the win so the next level unlocks on /ink-rumble.
        // User: "先玩完前一单元才会解锁后一单元".
        markCleared(enemyIdx);
        const isLast = enemyIdx + 1 >= ENEMIES.length;
        if (isLast) setPhase("victory");
        else { setCoins((c) => c + ENEMY_DEFEAT_REWARD); setPhase("between"); }
      } else {
        setGrid((g) => g.map((c, i) => (consumed.has(i) ? null : c)));
        setChain([]);
        setMissionRotation((r) => r + 1);
      }
      setVerdict(null);
    }, 700);
  };

  // ─── Phase routing ──────────────────────────────────────────────
  if (phase === "intro") return <IntroScreen onStart={(startIdx) => {
    setEnemyIdx(startIdx);
    setEnemyHp(ENEMIES[startIdx].maxHp);
    setPlayerHp(PLAYER_MAX_HP);
    setMissionRotation(0);
    setCombo(0);
    setChain([]);
    setPhase("battle");
  }} />;
  if (phase === "between") {
    return (
      <BetweenScreen
        defeated={enemy} next={ENEMIES[enemyIdx + 1]} coins={coins}
        onContinue={() => {
          const ni = enemyIdx + 1;
          setEnemyIdx(ni);
          setEnemyHp(ENEMIES[ni].maxHp);
          setPlayerHp(PLAYER_MAX_HP);
          setMissionRotation(0);
          setChain([]);
          setPhase("battle");
        }}
      />
    );
  }
  if (phase === "victory") return <VictoryScreen bestCombo={bestCombo} totalDamage={totalDamage} coins={coins} enemiesBeaten={ENEMIES.length} />;
  if (phase === "defeat") {
    return (
      <DefeatScreen
        defeatedBy={enemy} bestCombo={bestCombo} totalDamage={totalDamage}
        onRetry={() => {
          setEnemyIdx(0); setEnemyHp(ENEMIES[0].maxHp); setPlayerHp(PLAYER_MAX_HP);
          setCoins(STARTING_COINS); setMissionRotation(0);
          setCombo(0); setBestCombo(0); setTotalDamage(0);
          setDamageBuff(false); setChain([]);
          setPhase("battle");
        }}
      />
    );
  }

  // ─── Battle render ──────────────────────────────────────────────
  const acc = accentVars(enemy.accent);

  return (
    <div
      style={{
        background: "var(--background)",
        minHeight: "100dvh",
        // No more safe-area top here — the global mobile header is
        // now visible on game pages (it carries its own safe-area
        // inset) so doubling the padding was leaving a huge white
        // band at the top. User: "你那个 background 上面明明有那
        // 么大空间，你就不能把那个移上去吗？". Game wrapper now
        // starts flush against the header.
      }}
    >
    <div className="mx-auto max-w-xl px-2 sm:px-3 pt-2 pb-2 fade-up">
    {/* Top row — proper cinnabar BackButton (replaces the tiny grey
        "Quit" text that lived inside the dark VsStrip). User
        screenshot showed the battle had no visible back affordance —
        this is the same pill used everywhere else in the app, on its
        own row above the dark stage so it never collides with the
        battle UI. Clicking opens the quit-confirm sheet just like the
        old Quit text did. */}
    {/* User: "back button is too big". Shrunk from h-9 px-3 / 12px
        (which matched primary CTAs and competed with the battle UI)
        to h-7 px-2.5 / 10.5px — chip-sized, still cinnabar so the
        affordance is obvious, but visually subordinate to Attack /
        Shuffle / Hint which are the real focal points. Removed the
        chunky 4px hard ledge for a softer 2px drop so it doesn't
        read like a "primary action". */}
    {/* Compact Back row. The global mobile header above handles the
        safe-area inset, so this just needs normal vertical rhythm. */}
    <div className="mb-2">
      <button
        type="button"
        onClick={() => { hapticTap(); setQuitOpen(true); }}
        className="press inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-white text-[10.5px] font-extrabold tracking-tight"
        style={{
          background: "var(--cinnabar)",
          boxShadow: "0 2px 0 var(--cinnabar-deep)",
        }}
        aria-label="Quit battle and go back"
      >
        <span aria-hidden style={{ fontSize: 11, lineHeight: 1 }}>←</span>
        Back
      </button>
    </div>
    {/* DARK STAGE FRAME — wraps the entire battle scene. Gives the
        play area a contained "game window" feel like Ratio Rumble's
        scene, while the surrounding cream page keeps it consistent
        with the rest of the app. Subtle vertical gradient + crisp
        border + outer drop shadow give it weight. */}
    <div
      style={{
        background:
          "linear-gradient(180deg, #232a4d 0%, #161a35 60%, #0e1228 100%)",
        borderRadius: 26,
        padding: 10,
        // Deeper, bigger shadow stack — stage really lifts off the page
        boxShadow: [
          "0 32px 60px -16px rgba(13,17,36,0.55)",  // big soft halo far below
          "0 16px 28px -8px rgba(13,17,36,0.40)",   // mid drop
          "0 6px 12px -2px rgba(13,17,36,0.30)",    // close hard shadow
          "0 1px 0 rgba(255,255,255,0.06) inset",   // tiny top rim highlight
        ].join(", "),
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <VsStrip
        enemyIdx={enemyIdx} enemy={enemy} enemyHp={enemyHp} playerHp={playerHp}
        combo={combo} damageBuff={damageBuff}
        enemyShake={enemyShake} playerShake={playerShake}
        verdict={verdict} verdictKey={verdictKey} accent={acc}
        onQuit={() => { hapticTap(); setQuitOpen(true); }}
      />

      {/* Mission + Chain FUSED into one banner — Ratio-Rumble style.
          The old 50/50 split (Recipe card | Cauldron card) was the
          single biggest "this looks messy" complaint from the user:
          two cards of unequal content sat side-by-side, the cauldron
          was empty most of the time ("Drag tiles to chain →"), and
          the seams broke the flow between "what to build" and
          "what you've built so far". Now: prompt + recipe live up top,
          chain area lives directly below as a thin strip that only
          earns space when there's something to show. */}
      <div className="mt-2 sm:mt-3">
        <MissionPanel
          mission={mission}
          preview={preview}
          chain={chain}
          grid={grid}
          onClear={onClearChain}
        />
      </div>

      {/* Grid full-width below Mission + Chain */}
      <div className="mt-2 sm:mt-3">
        <WordGrid
          grid={grid}
          chain={chain}
          hintIdx={hintIdx}
          onTileDown={onTileDown}
          onTileEnter={tryExtend}
          isDragging={isDragging}
        />
      </div>

      <ActionBar
        onAttack={onAttack} onShuffle={onShuffle} onHint={onHint}
        onBuyDamage={onBuyDamage} onBuyHeal={onBuyHeal} onBuyDefuse={onBuyDefuse}
        canAttack={canAttack} coins={coins} damageBuff={damageBuff}
        playerHp={playerHp} accent={acc}
      />

      {quitOpen && (
        <Sheet open onClose={() => setQuitOpen(false)} ariaLabel="Quit Ink Rumble?">
          <div aria-hidden className="font-hanzi text-5xl text-center mb-3" style={{ fontWeight: 500, color: "var(--cinnabar-deep)" }}>退</div>
          <h3 className="text-xl font-extrabold tracking-tight text-center mb-1">Quit the rumble?</h3>
          <p className="text-sm text-muted-foreground text-center leading-relaxed mb-5">Your combo, HP, and progress on this enemy will end.</p>
          <div className="space-y-2">
            <button type="button" onClick={() => setQuitOpen(false)} className="btn-duo btn-duo-jade">Keep going</button>
            <Link href="/game" className="block w-full h-11 rounded-full text-center leading-[44px] text-sm font-bold text-cinnabar-deep hover:bg-cinnabar-soft/40 transition-colors">Quit</Link>
          </div>
        </Sheet>
      )}
    </div>
    </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────
//                         Subcomponents
// ────────────────────────────────────────────────────────────────────

function VsStrip({
  enemyIdx, enemy, enemyHp, playerHp, combo, damageBuff,
  enemyShake, playerShake, verdict, verdictKey, accent, onQuit,
}: {
  enemyIdx: number; enemy: Enemy; enemyHp: number; playerHp: number;
  combo: number; damageBuff: boolean; enemyShake: boolean; playerShake: boolean;
  verdict: Verdict | null; verdictKey: number;
  accent: { base: string; soft: string; deep: string }; onQuit: () => void;
}) {
  const enemyPct = Math.max(0, Math.min(100, (enemyHp / enemy.maxHp) * 100));
  const playerPct = Math.max(0, Math.min(100, (playerHp / PLAYER_MAX_HP) * 100));
  const mult = comboMultiplier(combo);

  // Ratio-Rumble-style stacked VsStrip. Was: 5-column cramped row
  // ( 笔 seal | YOU bar | Lvl chip | ENEMY bar | enemy seal ). Now:
  // ENEMY block on top (big portrait + name + HP — that's who you're
  // fighting, deserves visual priority), Lvl chip floats between as
  // a quiet divider, YOU bar below as a thin pill (you don't need a
  // 笔 portrait — the whole game IS you wielding the brush). User
  // feedback: "the page look very unclean and bad".
  return (
    <div
      className="relative rounded-3xl p-3 sm:p-3.5"
      style={{ background: "var(--surface)", boxShadow: "0 4px 10px -3px rgba(0,0,0,0.12)" }}
    >
      {/* ── Enemy row — big portrait on the right, name + HP bar fill
            the left. Damage burst floats above the bar. ─────────── */}
      <div className={`relative flex items-center gap-3 ${enemyShake ? "rumble-shake" : ""}`}>
        <div className="relative flex-1 min-w-0">
          {verdict && verdict.damage > 0 && <DamageBurst key={verdictKey} verdict={verdict} />}
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span
              className="text-[11px] sm:text-[12px] font-extrabold tracking-tight truncate"
              style={{ color: accent.deep }}
            >
              {enemy.name.toUpperCase()} · {enemy.nameZh}
            </span>
            <span
              key={enemyIdx}
              className="pop inline-flex items-center gap-1 rounded-full px-2 h-5 shrink-0"
              style={{ background: "var(--foreground)", color: "var(--background)" }}
            >
              <span className="text-[8px] uppercase tracking-[0.22em] font-extrabold opacity-65 leading-none">Lvl</span>
              <span className="text-[11px] font-extrabold tabular-nums leading-none">{enemyIdx + 1}</span>
            </span>
          </div>
          <div
            className="relative h-4 sm:h-5 rounded-full overflow-hidden"
            style={{
              background: "var(--muted)",
              boxShadow: "inset 0 1px 2px rgba(0,0,0,0.08)",
            }}
          >
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{
                width: `${enemyPct}%`,
                background: accent.base,
                boxShadow: "none",
              }}
            />
            <span
              className="absolute inset-0 grid place-items-center text-[10px] sm:text-[11px] font-extrabold tabular-nums text-white"
              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.25)" }}
            >
              {enemyHp} / {enemy.maxHp}
            </span>
          </div>
        </div>
        <div
          className="grid place-items-center rounded-2xl shrink-0 font-hanzi"
          style={{
            width: 56, height: 56,
            background: accent.base, color: "#fff",
            fontSize: 32, fontWeight: 700, lineHeight: 1,
            boxShadow: `0 4px 8px -2px ${accent.deep}`,
          }}
        >
          {enemy.seal}
        </div>
      </div>

      {/* ── You row — thin pill below the enemy. No avatar. Just the
            label, any active buffs / combo, and the HP bar. The brush
            (笔) is YOU — no need for a seal next to a HP bar. ────── */}
      <div className={`mt-2.5 ${playerShake ? "rumble-shake" : ""}`}>
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <span className="text-[10px] sm:text-[11px] font-extrabold tracking-tight text-jade-deep">
            YOU · 笔
          </span>
          <div className="flex items-baseline gap-1">
            {damageBuff && (
              <span className="text-[8px] uppercase tracking-[0.18em] font-extrabold px-1.5 py-0.5 rounded-full bg-cinnabar-soft text-cinnabar-deep">
                ⚔×1.5
              </span>
            )}
            {combo >= 2 && (
              <span className="spring text-[10px] font-extrabold tabular-nums text-cinnabar-deep">
                连×{mult}
              </span>
            )}
          </div>
        </div>
        <div
          className="relative h-3 sm:h-3.5 rounded-full overflow-hidden"
          style={{
            background: "var(--muted)",
            boxShadow: "inset 0 1px 2px rgba(0,0,0,0.08)",
          }}
          dir="rtl"
        >
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{
              width: `${playerPct}%`,
              background: playerPct < 30 ? "var(--cinnabar)" : "var(--jade)",
              boxShadow: "none",
            }}
          />
          <span
            className="absolute inset-0 grid place-items-center text-[9px] sm:text-[10px] font-extrabold tabular-nums text-white"
            style={{ textShadow: "0 1px 2px rgba(0,0,0,0.25)", direction: "ltr" }}
          >
            {playerHp} / {PLAYER_MAX_HP}
          </span>
        </div>
      </div>

      <style jsx>{`
        @keyframes rumble-shake { 0%,100%{transform:translateX(0);} 25%{transform:translateX(-3px);} 75%{transform:translateX(3px);} }
        .rumble-shake { animation: rumble-shake 320ms cubic-bezier(0.36, 0.07, 0.19, 0.97); }
      `}</style>
    </div>
  );
}

function DamageBurst({ verdict }: { verdict: Verdict }) {
  const color =
    verdict.quality === "perfect" ? "var(--cinnabar-deep)" :
    verdict.quality === "great" ? "var(--jade-deep)" :
    verdict.quality === "good" ? "var(--breeze-deep)" : "var(--foreground)";
  return (
    <div aria-live="polite" style={{ position: "absolute", top: -8, right: 8, pointerEvents: "none", zIndex: 5, color, textAlign: "right", animation: "rumble-burst 900ms cubic-bezier(0.2, 0.8, 0.2, 1) both" }}>
      <div className="text-2xl font-extrabold tabular-nums leading-none">−{verdict.damage}</div>
      <div className="text-[9px] uppercase tracking-[0.2em] font-extrabold opacity-80">{verdict.quality}</div>
      <style jsx>{`
        @keyframes rumble-burst { 0%{opacity:0;transform:translateY(0) scale(0.85);} 25%{opacity:1;transform:translateY(-6px) scale(1.08);} 100%{opacity:0;transform:translateY(-32px) scale(1);} }
      `}</style>
    </div>
  );
}

/**
 * MissionPanel — the new fused recipe + chain banner that replaces
 * the old `RecipeStrip` + `CauldronStrip` 50/50 row.
 *
 * Why fused: the old layout put the recipe and the chain area in two
 * separate cards side-by-side. The cauldron was empty most of the
 * time (just an "edit pencil" icon + "Drag tiles to chain →" hint),
 * which made the page look unfinished and broke the eye-flow between
 * "what to build" (left card) and "what you've built" (right card).
 *
 * Now: one panel, three stacked rows.
 *   • Row 1 — prompt (Chinese big, English sub) + ✕ Clear (only when
 *     a chain exists).
 *   • Row 2 — recipe dots (主 + 动 + 宾). Filled dots flip to solid
 *     with a green ✓ corner the moment they match.
 *   • Row 3 — chain preview chips. ONLY renders when chain has tiles,
 *     so the panel collapses to two compact rows in the idle state
 *     and grows when you start dragging. No more empty-state ghost
 *     card eating vertical space.
 *
 * Ratio-Rumble parity: their "Your Potion" + "Recipe" sit in a single
 * vertical block above the grid. Same idea here — one cohesive
 * "mission" surface, no seams.
 */
function MissionPanel({
  mission, preview, chain, grid, onClear,
}: {
  mission: Mission;
  preview: Verdict;
  chain: number[];
  grid: (Word | null)[];
  onClear: () => void;
}) {
  const empty = chain.length === 0;
  const chainWords = chain.map((i) => grid[i]).filter((w): w is Word => w !== null);

  return (
    <div
      className="relative rounded-2xl px-3.5 py-3"
      style={{
        background: "var(--surface)",
        boxShadow: "0 4px 10px -3px rgba(0,0,0,0.12)",
      }}
    >
      {/* Row 1 — prompt + Clear (clear only renders when chain has tiles) */}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div
            className="font-hanzi text-[15px] leading-tight"
            style={{ fontWeight: 700 }}
          >
            {mission.prompt}
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
            {mission.promptEn}
          </div>
        </div>
        {!empty && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear chain"
            className="press shrink-0 inline-flex items-center justify-center h-7 px-2.5 rounded-full text-[10px] uppercase tracking-[0.18em] font-extrabold text-cinnabar-deep"
            style={{
              background: "var(--cinnabar-soft)",
              border: "1px solid color-mix(in srgb, var(--cinnabar) 30%, transparent)",
            }}
          >
            ✕ Clear
          </button>
        )}
      </div>

      {/* Row 2 — recipe dots. Same big colored "ingredient dots" the
          old RecipeStrip used, kept verbatim because the user has
          praised this look before. Soft-pastel when empty → solid
          with green ✓ corner when matched. */}
      <div className="flex items-center gap-1.5 mt-2">
        {mission.recipe.map((slot, i) => {
          const filled = !!preview.slotResults[i]?.word;
          const c = roleColor(slot.role);
          const lbl = ROLE_LABEL[slot.role];
          return (
            <span key={i} className="contents">
              <span
                className="relative inline-flex items-center justify-center font-hanzi transition-all rumble-recipe-dot"
                style={{
                  width: 34, height: 34, borderRadius: 999,
                  background: filled ? c.base : c.soft,
                  color: filled ? "#fff" : c.deep,
                  fontSize: 16, fontWeight: 800, lineHeight: 1,
                  border: filled
                    ? `2px solid ${c.deep}`
                    : `2px solid ${c.base}66`,
                  boxShadow: filled ? `0 4px 8px -2px ${c.deep}55` : "none",
                  transform: filled ? "scale(1.04)" : "scale(1)",
                }}
                aria-label={`${lbl.en}${filled ? " filled" : ""}`}
              >
                {lbl.zh}
                {filled && (
                  <span
                    className="absolute -top-1 -right-1 grid place-items-center text-[8px]"
                    style={{
                      width: 14, height: 14, borderRadius: 999,
                      background: "var(--jade)", color: "#fff", fontWeight: 800,
                    }}
                    aria-hidden
                  >✓</span>
                )}
              </span>
              {i < mission.recipe.length - 1 && (
                <span aria-hidden className="text-foreground/30 text-base font-bold leading-none">＋</span>
              )}
            </span>
          );
        })}
      </div>

      {/* Row 3 — chain preview. ONLY renders when there's something
          chained. No empty-state card. */}
      {!empty && (
        <div
          className="mt-2.5 pt-2.5 flex flex-wrap gap-1.5 items-baseline"
          style={{ borderTop: "1px dashed var(--border)" }}
        >
          {chainWords.map((w, i) => {
            const isExtra = preview.extraIdxs.includes(i);
            const c = roleColor(w.role);
            return (
              <span
                key={i}
                className="inline-flex items-baseline font-hanzi rounded-md px-1.5 py-0.5 text-base leading-none"
                style={{
                  fontWeight: 700,
                  background: isExtra ? "var(--muted)" : c.soft,
                  color: isExtra ? "var(--muted-foreground)" : c.deep,
                }}
              >
                {w.hanzi}
              </span>
            );
          })}
        </div>
      )}

      <style jsx>{`
        .rumble-recipe-dot {
          transition: transform 220ms cubic-bezier(0.2, 1.2, 0.3, 1),
                      background 220ms ease, border 220ms ease, box-shadow 220ms ease;
        }
      `}</style>
    </div>
  );
}

/**
 * Word Grid — drag-to-connect board.
 *
 * Key implementation details:
 *   - Each tile has `data-cell={idx}` so the global pointermove
 *     listener can identify which cell the pointer is over via
 *     elementFromPoint.
 *   - SVG overlay draws lines between consecutive chained tiles.
 *     viewBox uses (cols × rows) unit coords + non-scaling-stroke
 *     so lines look right at any grid size.
 *   - touchAction:none prevents the page scrolling during a drag.
 */
function WordGrid({
  grid, chain, hintIdx, onTileDown, onTileEnter, isDragging,
}: {
  grid: (Word | null)[];
  chain: number[];
  hintIdx: number | null;
  onTileDown: (idx: number) => void;
  onTileEnter: (idx: number) => void;
  isDragging: boolean;
}) {
  const chainPos = useMemo(() => {
    const m = new Map<number, number>();
    chain.forEach((idx, pos) => m.set(idx, pos));
    return m;
  }, [chain]);

  return (
    <div className="rounded-3xl p-2.5 sm:p-3 relative"
      style={{
        // Dark "game board" — the cream cards above and below sit on
        // light, but the tile grid is a black-lacquer tray that makes
        // the colored stones pop. Like a real go board.
        background: "var(--foreground)",
        boxShadow: "0 8px 20px -6px rgba(15,18,28,0.35), inset 0 0 0 1px rgba(255,255,255,0.06)",
        touchAction: "none",
        userSelect: "none",
      }}>
      {/* SVG connection lines between chained tiles */}
      <svg
        viewBox={`0 0 ${GRID_COLS} ${GRID_ROWS}`}
        preserveAspectRatio="none"
        className="absolute pointer-events-none"
        style={{ inset: "10px", zIndex: 2 }}
        aria-hidden
      >
        {chain.length >= 2 && chain.slice(0, -1).map((idxA, i) => {
          const idxB = chain[i + 1];
          const wA = grid[idxA];
          if (!wA) return null;
          const rA = Math.floor(idxA / GRID_COLS), colA = idxA % GRID_COLS;
          const rB = Math.floor(idxB / GRID_COLS), colB = idxB % GRID_COLS;
          // Stagger compensation. Odd rows are translated +0.5 columns
          // in CSS and overlap ~6% vertically via margin-top:-6%. The
          // SVG viewBox is GRID_COLS × GRID_ROWS but the rendered
          // layout is denser, so we project tile centres into THAT
          // visual space:
          //   x = col + 0.5 + (row % 2 === 1 ? 0.5 : 0)
          //   y = row * 0.94 + 0.5  (vertical squeeze matches CSS)
          // Without this the chain lines pointed to ghost positions
          // off to the side of the actual tiles.
          const Y_SQUEEZE = 0.94;
          const x1 = colA + 0.5 + (rA % 2 === 1 ? 0.5 : 0);
          const y1 = rA * Y_SQUEEZE + 0.5;
          const x2 = colB + 0.5 + (rB % 2 === 1 ? 0.5 : 0);
          const y2 = rB * Y_SQUEEZE + 0.5;
          // Double-stroke: dark halo underneath + bright white line on top.
          // Reads cleanly against any tile colour.
          return (
            <g key={i}>
              <line
                x1={x1} y1={y1}
                x2={x2} y2={y2}
                stroke="rgba(15, 18, 28, 0.35)"
                strokeWidth={10}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={x1} y1={y1}
                x2={x2} y2={y2}
                stroke="#fff"
                strokeWidth={6}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          );
        })}
      </svg>

      {/* The grid — staggered Ratio-Rumble-style.
       *
       * Odd rows get translated half a tile to the right (CSS only)
       * and the rows overlap slightly vertically so the layout reads
       * as honeycomb rather than a chessboard. Data stays flat 5×5
       * row-major; only the VISUAL offset changes. SVG connection
       * lines above still use the same idx → (row, col) math because
       * they share the same viewBox.
       *
       * User: "Ratio Rumble 连线的可能比它更多，因为它的排列顺序是
       * 不一样的，Ratio Rumble 是那种穿插的形式". For now just the
       * visual stagger — neighbour rules still cardinal because the
       * pre-computed neighbour map hasn't been rewritten for offset
       * rows yet. Diagonals coming as a follow-up.
       */}
      <div className="relative" style={{ zIndex: 1 }}>
        {Array.from({ length: GRID_ROWS }, (_, r) => {
          const offset = r % 2 === 1;
          return (
            <div
              key={`row-${r}`}
              className="grid gap-1 sm:gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))`,
                transform: offset
                  ? `translateX(calc((100% / ${GRID_COLS}) / 2))`
                  : "none",
                // Overlap rows by ~6% so the layout packs vertically
                // and the honeycomb feel comes through.
                marginTop: r === 0 ? 0 : "-6%",
              }}
            >
              {grid.slice(r * GRID_COLS, (r + 1) * GRID_COLS).map((w, ci) => {
                const idx = r * GRID_COLS + ci;
                if (w === null) {
                  return (
                    <div
                      key={idx}
                      data-cell={idx}
                      className="rounded-2xl"
                      style={{
                        aspectRatio: "1 / 1",
                        background: "rgba(255,255,255,0.04)",
                        border: "1.5px dashed rgba(255,255,255,0.10)",
                      }}
                      aria-hidden
                    />
                  );
                }
          const c = roleColor(w.role);
          const pos = chainPos.get(idx);
          const inChain = pos !== undefined;
          const isHint = hintIdx === idx;
          const isDecoy = w.role === "decoy";

          // Ratio-Rumble-style uniform tiles. User: "为什么它有些字是
          // 黑色... 你就把它做成跟 Ratio Rumble 一模一样的格式".
          // Old design rendered decoys as dark-grey "background" pieces
          // that read as broken — the cleaner approach is one solid
          // colour per role with all tiles equally bright; the
          // GAMEPLAY logic still treats them as decoys (chain rules
          // reject them), but the LOOK is uniform.
          //
          // Decoys borrow a soft slate-blue tint so they still feel
          // visually distinct from active-recipe tiles (subjects /
          // verbs / objects all get their bright role colours), but
          // they're no longer "dark, sad cells" with low contrast.
          const decoyBg = "color-mix(in srgb, var(--breeze) 55%, var(--breeze-deep) 45%)";
          const decoyDeep = "var(--breeze-deep)";
          const tileBg = isDecoy ? decoyBg : c.base;
          const tileDeep = isDecoy ? decoyDeep : c.deep;
          // Flat solid tile — no inner highlight, no inner bottom
          // shadow. Just a tight drop shadow for depth.
          const tileShadow = inChain
            ? [
                `0 0 0 3px #fff`,
                `0 6px 12px -3px ${tileDeep}`,
              ].join(", ")
            : `0 3px 6px -2px ${tileDeep}80`;

          return (
            <button
              key={idx}
              type="button"
              data-cell={idx}
              onPointerDown={() => onTileDown(idx)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse" && (e.buttons & 1) && isDragging) {
                  onTileEnter(idx);
                }
              }}
              className={`rumble-tile relative rounded-[28px] grid place-items-center ${isHint ? "rumble-hint" : ""} ${inChain ? "rumble-tile-in-chain" : ""}`}
              style={{
                background: tileBg,
                // All tiles get white hanzi now — was grey-on-grey for
                // decoys, which made them look "off" / disabled.
                color: "#fff",
                border: 0,
                boxShadow: isHint
                  ? `0 0 0 4px rgba(232,154,60,0.35), ${tileShadow}`
                  : tileShadow,
                aspectRatio: "1 / 1",
                // Full opacity for everything — uniform tiles. The
                // decoy distinction lives in the slight slate tint
                // (vs the bright role colours) not in fade-out.
                opacity: 1,
                position: "relative",
                zIndex: inChain ? 3 : 1,
                touchAction: "none",
                userSelect: "none",
                // Stagger entry — Two Dots-style soft pop-in
                animation: `rumble-tile-in 360ms cubic-bezier(0.2, 1.2, 0.3, 1) both`,
                animationDelay: `${Math.min(idx, 16) * 25}ms`,
              }}
              aria-label={w.hanzi}
            >
              {/* Chain order badge — gem-like white circle */}
              {inChain && (
                <span aria-hidden className="absolute top-1.5 right-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-extrabold tabular-nums"
                  style={{
                    background: "#fff",
                    color: c.deep,
                    boxShadow: `0 2px 4px -1px ${c.deep}88`,
                  }}>{(pos as number) + 1}</span>
              )}
              {/* The hanzi — bold calligraphy, white on color, with
                  a subtle text-shadow for engraved-stone depth. */}
              <div className="font-hanzi leading-none"
                style={{
                  // Hanzi sized to nearly fill the tile — user said
                  // "字和旁边边框的空间很大，可以把它搞得紧凑一点".
                  // Single char: ~70% of tile. Multi-char shrinks to
                  // fit without ever feeling like a label crammed in
                  // a too-small box.
                  fontSize: w.hanzi.length === 1 ? 38 : w.hanzi.length === 2 ? 22 : 16,
                  fontWeight: 700,
                  color: isDecoy
                    ? "color-mix(in srgb, white 50%, transparent)"
                    : "#fff",
                  letterSpacing: w.hanzi.length === 1 ? "-0.02em" : "-0.04em",
                }}>
                {w.hanzi}
              </div>
            </button>
          );
              })}
            </div>
          );
        })}
      </div>
      <style jsx>{`
        @keyframes rumble-hint-pulse {
          0%,100% { box-shadow: 0 0 0 4px rgba(232,154,60,0.25), 0 2px 4px -2px var(--border); }
          50% { box-shadow: 0 0 0 8px rgba(232,154,60,0.18), 0 2px 4px -2px var(--border); }
        }
        .rumble-hint { animation: rumble-hint-pulse 1.4s ease-in-out infinite; }

        /* Tile entry — soft Two-Dots-style scale + fade in */
        @keyframes rumble-tile-in {
          from { opacity: 0; transform: scale(0.7); }
          to   { opacity: 1; transform: scale(1); }
        }

        /* Press feedback — gentle dip on tap */
        .rumble-tile {
          transition: transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1);
        }
        .rumble-tile:active {
          transform: scale(0.93) !important;
        }

        /* Chained tile pop — overrides entry to a slight lift */
        .rumble-tile-in-chain {
          transform: translateY(-3px) scale(1.04) !important;
          transition: transform 220ms cubic-bezier(0.2, 1.2, 0.3, 1);
        }
        .rumble-tile-in-chain:active {
          transform: translateY(-3px) scale(1.02) !important;
        }
      `}</style>
    </div>
  );
}

function ActionBar({
  onAttack, onShuffle, onHint, onBuyDamage, onBuyHeal, onBuyDefuse,
  canAttack, coins, damageBuff, playerHp, accent,
}: {
  onAttack: () => void; onShuffle: () => void; onHint: () => void;
  onBuyDamage: () => void; onBuyHeal: () => void; onBuyDefuse: () => void;
  canAttack: boolean; coins: number; damageBuff: boolean; playerHp: number;
  accent: { base: string; soft: string; deep: string };
}) {
  // Two-row layout — Ratio-Rumble parity. Top row is the BIG primary
  // ATTACK button (full-width on mobile, the only thing the user is
  // supposed to think about). Bottom row is a uniform horizontal
  // strip: coin chip on the left, powerups packed against the right
  // edge as fixed-size pills. The old layout crammed coin + 5 pills +
  // Attack into a single grid which wrapped awkwardly on phones
  // ("+Dmg x2 +xHP x0 Defuse x4" on one line, half the labels cut
  // off — user: "the page look very unclean and bad").
  return (
    <div
      className="mt-2 sm:mt-3 rounded-3xl p-2.5 sm:p-3 space-y-2"
      style={{ background: "var(--surface)", boxShadow: "0 4px 10px -3px rgba(0,0,0,0.12)" }}
    >
      {/* Row 1 — primary ATTACK. The only "should I tap this?" button
          on the page. Full width on mobile, capped on desktop. */}
      <button
        type="button"
        onClick={onAttack}
        disabled={!canAttack}
        className={`w-full h-12 px-5 rounded-full text-white text-base font-extrabold tracking-tight inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed ${canAttack ? "rumble-attack-ready" : ""}`}
        style={{
          background: canAttack ? accent.base : "var(--muted)",
          color: canAttack ? "#fff" : "var(--muted-foreground)",
          boxShadow: canAttack ? `0 5px 0 ${accent.deep}` : "none",
        }}
      >
        <span className="font-hanzi text-lg leading-none" style={{ fontWeight: 700 }}>攻</span>
        {canAttack ? "Attack" : "Chain a recipe…"}
      </button>

      {/* Row 2 — coin chip + powerups. One row, no wrapping. The chip
          + 5 pills share a single horizontal line; on narrow screens
          they shrink uniformly via overflow-x scroll, NOT wrap to a
          second line that breaks the rhythm of the panel. */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full bg-cinnabar-soft/60 px-2.5 h-8 shrink-0">
          <span
            aria-hidden
            className="grid place-items-center w-4 h-4 rounded-full font-hanzi text-[9px]"
            style={{ background: "var(--cinnabar)", color: "#fff", fontWeight: 700 }}
          >金</span>
          <span className="text-[13px] font-extrabold tabular-nums text-cinnabar-deep">{coins}</span>
        </div>
        <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto no-scrollbar">
          <PowerPill label="Shuffle" cost={POWERUP_COST.shuffle} onClick={onShuffle} affordable freeLabel />
          <PowerPill label="Hint" cost={POWERUP_COST.hint} onClick={onHint} affordable freeLabel />
          <PowerPill label="+Dmg" cost={POWERUP_COST.damage} onClick={onBuyDamage} affordable={coins >= POWERUP_COST.damage && !damageBuff} active={damageBuff} />
          <PowerPill label="+HP" cost={POWERUP_COST.heal} onClick={onBuyHeal} affordable={coins >= POWERUP_COST.heal && playerHp < PLAYER_MAX_HP} />
          <PowerPill label="Defuse" cost={POWERUP_COST.defuse} onClick={onBuyDefuse} affordable={coins >= POWERUP_COST.defuse} />
        </div>
      </div>
      <style jsx>{`
        @keyframes rumble-attack-pulse {
          0%, 100% { transform: translateY(0); filter: brightness(1); }
          50%      { transform: translateY(-1px); filter: brightness(1.12); }
        }
        .rumble-attack-ready {
          animation: rumble-attack-pulse 1.4s ease-in-out infinite;
        }
        .rumble-attack-ready:active {
          animation: none;
          transform: translateY(2px) !important;
        }
      `}</style>
    </div>
  );
}

function PowerPill({ label, cost, onClick, affordable, active, freeLabel }: {
  label: string; cost: number; onClick: () => void; affordable: boolean; active?: boolean; freeLabel?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={!affordable}
      className="press inline-flex items-center gap-1 h-9 px-2 rounded-full text-[11px] sm:text-[12px] font-extrabold tracking-tight disabled:opacity-35 disabled:cursor-not-allowed transition-all"
      style={{
        background: active ? "var(--cinnabar)" : "var(--background)",
        color: active ? "#fff" : "var(--foreground)",
        border: active ? "none" : "1.5px solid var(--border)",
        boxShadow: active ? "0 2px 0 var(--cinnabar-deep)" : "none",
      }}>
      <span className="whitespace-nowrap">{label}</span>
      {cost > 0 ? (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold tabular-nums px-1 py-0.5 rounded-full"
          style={{ background: active ? "rgba(255,255,255,0.22)" : "var(--cinnabar-soft)", color: active ? "#fff" : "var(--cinnabar-deep)" }}>
          <span aria-hidden className="font-hanzi text-[8px] leading-none">金</span>{cost}
        </span>
      ) : freeLabel ? (
        <span className="text-[9px] uppercase tracking-[0.18em] font-extrabold px-1 rounded-full text-jade-deep bg-jade-soft/60">Free</span>
      ) : null}
    </button>
  );
}

// ─── Phase screens ──────────────────────────────────────────────────

/**
 * Level select — Ratio-Rumble-style map. Shows all 5 foes as a
 * vertical journey. Each row is a tappable level card. Player can
 * jump to any level (no progress gating yet — practice mode style).
 */
function IntroScreen({ onStart }: { onStart: (idx: number) => void }) {
  // Highest playable level — clears persisted in localStorage. Level 0
  // is always unlocked; every cleared enemy unlocks the next.
  const [unlockCeiling, setUnlockCeiling] = useState<number>(0);
  // Which level is "active" in the side preview pane (desktop only).
  // Defaults to the next playable level so the user sees what's up
  // next without having to interact first.
  const [previewIdx, setPreviewIdx] = useState<number>(0);

  useEffect(() => {
    const refresh = () => {
      const u = highestUnlocked();
      setUnlockCeiling(u);
      setPreviewIdx((cur) => Math.min(cur, u));
    };
    refresh();
    return subscribeRumbleProgress(refresh);
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 fade-up">
      <div className="mb-3"><BackButton fallbackHref="/game" label="Back" variant="pill" /></div>

      <div className="text-center mb-5">
        <div className="font-hanzi text-[72px] leading-none text-cinnabar-deep mb-2" style={{ fontWeight: 600 }}>
          斗
        </div>
      </div>

      {/* Two-column grid on desktop: level list (left) + monster
          preview box (right). On mobile the right pane is hidden so
          the list is full-width. Matches the Ratio Rumble pattern the
          user pointed at. */}
      <div className="md:grid md:grid-cols-[1fr_300px] md:gap-6 md:items-start">
        <div>
          <ol className="relative space-y-2.5">
            {/* Dotted spine on the left of the level numbers */}
            <span
              aria-hidden
              className="absolute"
              style={{
                left: 26,
                top: 30,
                bottom: 30,
                width: 2,
                background:
                  "repeating-linear-gradient(180deg, var(--border) 0, var(--border) 4px, transparent 4px, transparent 8px)",
              }}
            />
            {ENEMIES.map((e, i) => {
              const acc = accentVars(e.accent);
              const diffDots = Math.min(5, Math.max(1, Math.floor(e.maxHp / 60)));
              const locked = i > unlockCeiling;
              const isNext = i === unlockCeiling;
              const isActivePreview = previewIdx === i;
              return (
                <li key={e.id} className="relative">
                  <button
                    type="button"
                    disabled={locked}
                    onMouseEnter={() => !locked && setPreviewIdx(i)}
                    onFocus={() => !locked && setPreviewIdx(i)}
                    onClick={() => {
                      if (locked) {
                        hapticError();
                        return;
                      }
                      setPreviewIdx(i);
                      onStart(i);
                    }}
                    className="rumble-level-card w-full flex items-center gap-3 rounded-2xl px-3 py-3 text-left"
                    style={{
                      background: "var(--surface)",
                      border: locked
                        ? "1px dashed var(--border)"
                        : isNext
                          ? `1.5px solid ${acc.base}`
                          : isActivePreview
                            ? "1.5px solid var(--foreground)"
                            : "1px solid var(--border)",
                      boxShadow:
                        isNext
                          ? `0 6px 14px -4px ${acc.deep}40, 0 2px 4px -1px rgba(0,0,0,0.08)`
                          : "0 2px 6px -2px rgba(0,0,0,0.06)",
                      position: "relative",
                      zIndex: 1,
                      opacity: locked ? 0.55 : 1,
                      cursor: locked ? "not-allowed" : "pointer",
                    }}
                  >
                    {/* Monster portrait — replaces the seal hanzi.
                        Locked tiles desaturate to gray. */}
                    <div
                      className="grid place-items-center shrink-0 relative overflow-hidden"
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 18,
                        background: locked ? "var(--muted)" : acc.base,
                        color: "#fff",
                        boxShadow: locked ? "none" : `0 4px 8px -2px ${acc.deep}`,
                      }}
                    >
                      <EnemyMonster index={i} size={48} muted={locked} />
                      <span
                        className="absolute -bottom-1 -left-1 grid place-items-center text-[10px] font-extrabold tabular-nums"
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 999,
                          background: "var(--foreground)",
                          color: "var(--background)",
                          border: "2px solid var(--background)",
                        }}
                      >
                        {i + 1}
                      </span>
                    </div>

                    {/* English name + HP + difficulty stars. No Chinese
                        name, no italic flavor — per user "中文那些'墨灵'
                        之类的也删掉" + "Has read every scroll Twice 这些
                        都删掉". */}
                    <div className="flex-1 min-w-0">
                      <div className="font-extrabold text-[15px] tracking-tight truncate mb-1">
                        {e.name}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[10px] uppercase tracking-[0.16em] font-extrabold tabular-nums"
                          style={{ color: locked ? "var(--muted-foreground)" : acc.deep }}
                        >
                          {e.maxHp} HP
                        </span>
                        <span className="text-foreground/30 text-[10px]">·</span>
                        <span aria-hidden className="inline-flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, di) => (
                            <span
                              key={di}
                              className="text-[10px] leading-none"
                              style={{
                                color: locked
                                  ? "var(--border)"
                                  : di < diffDots
                                    ? acc.base
                                    : "var(--border)",
                              }}
                            >
                              ★
                            </span>
                          ))}
                        </span>
                      </div>
                    </div>

                    {/* Right side — Start ribbon for next playable,
                        lock icon for gated, plain arrow otherwise. */}
                    {locked ? (
                      <span
                        aria-label="Locked"
                        className="grid place-items-center shrink-0"
                        style={{
                          width: 30,
                          height: 30,
                          color: "var(--muted-foreground)",
                          fontSize: 16,
                        }}
                      >
                        🔒
                      </span>
                    ) : isNext ? (
                      <span
                        className="text-[10px] uppercase tracking-[0.18em] font-extrabold px-2.5 py-1 rounded-full text-white whitespace-nowrap shrink-0"
                        style={{ background: acc.base }}
                      >
                        Start
                      </span>
                    ) : (
                      <span
                        className="text-foreground/40 text-xl shrink-0 leading-none"
                        aria-hidden
                      >
                        →
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Desktop-only side preview pane — Ratio-Rumble-style "box
            beside the list" showing the currently-selected enemy with
            their monster portrait and stats. Sticky so it follows the
            user as they scroll the list. Hidden on mobile. */}
        <aside className="hidden md:block md:sticky md:top-6">
          <RumblePreviewPane
            idx={previewIdx}
            locked={previewIdx > unlockCeiling}
            onStart={() => {
              if (previewIdx > unlockCeiling) {
                hapticError();
                return;
              }
              onStart(previewIdx);
            }}
          />
        </aside>
      </div>

      <style jsx>{`
        .rumble-level-card { transition: transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1); }
        .rumble-level-card:active:not(:disabled) { transform: scale(0.98); }
      `}</style>
    </div>
  );
}

/**
 * The "box beside the list" — shows the currently-hovered or
 * currently-selected enemy at a larger size, with their monster
 * portrait, name, HP, and a start CTA. Desktop-only.
 */
function RumblePreviewPane({
  idx,
  locked,
  onStart,
}: {
  idx: number;
  locked: boolean;
  onStart: () => void;
}) {
  const e = ENEMIES[idx];
  if (!e) return null;
  const acc = accentVars(e.accent);
  return (
    <div
      className="rounded-3xl p-5 text-center"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        boxShadow: "0 12px 28px -12px rgba(15,18,28,0.18)",
      }}
    >
      {/* Big monster tile */}
      <div
        className="mx-auto grid place-items-center mb-4"
        style={{
          width: 140,
          height: 140,
          borderRadius: 32,
          background: locked ? "var(--muted)" : acc.base,
          boxShadow: locked ? "none" : `0 12px 22px -8px ${acc.deep}`,
          color: "white",
        }}
      >
        <EnemyMonsterLarge index={idx} accent={e.accent} size={140} />
      </div>

      <div
        className="text-[10px] uppercase tracking-[0.32em] font-extrabold mb-1"
        style={{ color: locked ? "var(--muted-foreground)" : acc.deep }}
      >
        Level {idx + 1}
      </div>
      <h3 className="text-xl font-extrabold tracking-tight mb-1">{e.name}</h3>

      <div className="text-sm text-muted-foreground tabular-nums mb-5">
        {e.maxHp} HP
      </div>

      {locked ? (
        <div
          className="text-[12px] font-bold flex items-center justify-center gap-1.5"
          style={{ color: "var(--muted-foreground)" }}
        >
          🔒 Clear the previous level to unlock
        </div>
      ) : (
        <button
          type="button"
          onClick={onStart}
          className="press w-full h-12 rounded-full text-white text-sm font-extrabold tracking-tight"
          style={{
            background: acc.base,
            boxShadow: `0 5px 0 ${acc.deep}`,
          }}
        >
          Start →
        </button>
      )}
    </div>
  );
}

function RoleChip({ role }: { role: Role }) {
  const c = roleColor(role);
  const lbl = ROLE_LABEL[role];
  return (
    <div className="rounded-xl px-2.5 py-2 text-center" style={{ background: c.soft, border: `1.5px solid ${c.base}40` }}>
      <div className="font-hanzi text-base leading-none mb-0.5" style={{ fontWeight: 700, color: c.deep }}>{lbl.zh}</div>
      <div className="text-[9px] uppercase tracking-[0.16em] font-extrabold" style={{ color: c.deep }}>{lbl.en}</div>
    </div>
  );
}

function RuleSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-bold mb-1.5">{title}</div>
      <div className="text-sm text-foreground/85 leading-relaxed">{children}</div>
    </div>
  );
}

function RuleRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-0.5">
      <span className="text-[13px] text-foreground/80">{label}</span>
      <span className="text-[13px] font-extrabold tabular-nums text-cinnabar-deep whitespace-nowrap">{value}</span>
    </div>
  );
}

function BetweenScreen({ defeated, next, coins, onContinue }: { defeated: Enemy; next: Enemy; coins: number; onContinue: () => void }) {
  const acc = accentVars(defeated.accent);
  const nextAcc = accentVars(next.accent);
  return (
    <div className="mx-auto max-w-md px-5 py-10 fade-up text-center">
      <ConfettiBurst />
      {/* "Defeated · 胜" eyebrow + flavor italic both stripped per
          user. Seal hanzi + foe-name title is the whole headline. */}
      <div className="font-hanzi text-[110px] leading-none mb-3 spring" style={{ fontWeight: 600, color: acc.deep }}>{defeated.seal}</div>
      <h2 className="text-2xl font-extrabold tracking-tight mb-3">{defeated.name} falls.</h2>
      <div className="inline-flex items-center gap-1.5 rounded-full bg-cinnabar-soft/60 px-3 py-1 text-sm text-cinnabar-deep font-extrabold mb-6">
        <span aria-hidden className="font-hanzi text-base">金</span>+10 · total {coins}
      </div>
      <div className="rounded-3xl bg-surface p-5 mb-6 text-left" style={{ border: "1px solid var(--border)", borderLeft: `4px solid ${nextAcc.base}` }}>
        {/* "Next foe" eyebrow + flavor italic both stripped. The seal
            chip + name + HP gives all the info needed. */}
        <div className="flex items-center gap-3">
          <div className="grid place-items-center w-12 h-12 rounded-xl font-hanzi shrink-0" style={{ background: nextAcc.soft, color: nextAcc.deep, fontSize: 26, fontWeight: 700 }}>{next.seal}</div>
          <div className="min-w-0 flex-1">
            <div className="text-base font-extrabold tracking-tight">{next.name} <span className="font-hanzi text-sm text-foreground/55 ml-1" style={{ fontWeight: 500 }}>{next.nameZh}</span></div>
          </div>
          <div className="text-[12px] tabular-nums font-extrabold" style={{ color: nextAcc.deep }}>{next.maxHp} HP</div>
        </div>
      </div>
      <button type="button" onClick={onContinue} className="btn-duo btn-duo-jade">Next round →</button>
    </div>
  );
}

function VictoryScreen({ bestCombo, totalDamage, coins, enemiesBeaten }: { bestCombo: number; totalDamage: number; coins: number; enemiesBeaten: number }) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    hapticTriumph();
    soundComplete();
  }, []);
  return (
    <div className="mx-auto max-w-md px-5 py-10 fade-up text-center">
      <ConfettiBurst />
      {/* "Rumble complete · 大胜" eyebrow + "The ink settles…" flavor
          line stripped. 胜 seal + "All five fall." is enough. */}
      <div className="font-hanzi text-[120px] leading-none text-cinnabar-deep mb-3 spring" style={{ fontWeight: 600 }}>胜</div>
      <h2 className="text-3xl font-extrabold tracking-tight mb-7">All five fall.</h2>
      <div className="grid grid-cols-4 gap-2 max-w-md mx-auto mb-7">
        <Stat label="Foes" value={String(enemiesBeaten)} sub={`/ ${ENEMIES.length}`} />
        <Stat label="Combo" value={`×${bestCombo}`} sub="best" />
        <Stat label="Damage" value={String(totalDamage)} sub="total" />
        <Stat label="Coins" value={String(coins)} sub="kept" />
      </div>
      <div className="flex flex-col gap-2 max-w-xs mx-auto">
        <Link href="/game" className="btn-duo btn-duo-cinnabar">Back to games</Link>
        <Link href="/ink-rumble" className="btn-duo btn-duo-ghost btn-duo-sm">Rumble again →</Link>
      </div>
    </div>
  );
}

function DefeatScreen({ defeatedBy, bestCombo, totalDamage, onRetry }: { defeatedBy: Enemy; bestCombo: number; totalDamage: number; onRetry: () => void }) {
  const acc = accentVars(defeatedBy.accent);
  return (
    <div className="mx-auto max-w-md px-5 py-10 fade-up text-center">
      {/* "Defeated · 负" eyebrow + "The brush ran dry…" flavor line
          stripped. */}
      <div className="font-hanzi text-[110px] leading-none mb-3" style={{ fontWeight: 600, color: acc.deep }}>{defeatedBy.seal}</div>
      <h2 className="text-2xl font-extrabold tracking-tight mb-7">{defeatedBy.name} stands.</h2>
      <div className="grid grid-cols-2 gap-2 max-w-xs mx-auto mb-7">
        <Stat label="Best combo" value={`×${bestCombo}`} sub="streak" />
        <Stat label="Damage" value={String(totalDamage)} sub="total" />
      </div>
      <div className="flex flex-col gap-2 max-w-xs mx-auto">
        <button type="button" onClick={onRetry} className="btn-duo btn-duo-cinnabar">Try again →</button>
        <Link href="/game" className="btn-duo btn-duo-ghost btn-duo-sm">Back to games</Link>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl bg-background px-3 py-3 text-center" style={{ border: "1px solid var(--border)" }}>
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1">{label}</div>
      <div className="text-lg font-extrabold tabular-nums leading-none">{value}</div>
      <div className="text-[10px] text-muted-foreground mt-1">{sub}</div>
    </div>
  );
}
