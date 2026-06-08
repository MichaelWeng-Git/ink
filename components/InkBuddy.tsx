"use client";

import { cn } from "@/lib/utils";

// 墨点小伙伴 —— 反 Duolingo 猫头鹰。
// 一团带笔尖、带小胳膊的墨，不张嘴、不催促。
// 呼吸 + 偶尔挥手是它仅有的"表情"。
//
// `pressed` prop adds a "boop" reaction: arms fling out wide, body
// squashes briefly. Live tab toggles this on tap so the mascot reads
// as ACTIVELY RESPONDING to touch, not just shrinking. User feedback:
// "点一下它手张开，手的距离和身体拉得很远，然后关起来再拉进来".

// Native InkBuddy renders these 5 expressions directly. Anything else
// callers send (the Mò Mò / Tone Sleuth / Diary teaser stack uses
// "thinking" / "curious" / "playful" / "sleepy") is normalised through
// MOOD_ALIAS below so InkBuddy never receives an unknown string.
type Mood = "idle" | "happy" | "wave" | "wink" | "sleep";
// Wider union accepted at the public prop — covers every mood string
// callers throw at us. Maps down to the 5 native renders. Resolves
// the TS2322 errors that were stacked up against InkBuddy because
// callers' Mood unions ("thinking" / "curious" / "playful") didn't
// match the narrow internal one.
export type InkBuddyMood = Mood | "thinking" | "curious" | "playful" | "sleepy";
const MOOD_ALIAS: Record<string, Mood> = {
  thinking: "idle",
  curious: "idle",
  playful: "happy",
  sleepy: "sleep",
};
function resolveMood(m: InkBuddyMood | undefined): Mood {
  if (!m) return "idle";
  // Native moods pass straight through; anything else maps to a
  // sensible fallback. Default to "idle" if we get something we've
  // never seen, so a typo can't blank out the mascot.
  return (MOOD_ALIAS[m] ?? (m as Mood)) || "idle";
}

export default function InkBuddy({
  size = 72,
  mood: moodProp = "idle",
  className = "",
  tint = "var(--cinnabar)",
  pressed = false,
}: {
  size?: number;
  mood?: InkBuddyMood;
  className?: string;
  tint?: string;
  pressed?: boolean;
}) {
  const mood: Mood = resolveMood(moodProp);
  const eyeOpenL = mood !== "sleep";
  const eyeOpenR = mood !== "sleep" && mood !== "wink";
  const waving = mood === "wave" || mood === "happy";

  // Boop kinematics — left arm flies LEFT-and-OUT, right arm flies
  // RIGHT-and-OUT, body squashes (wider, shorter). Snappy out (90ms),
  // springy in (260ms with overshoot).
  const armPressTransition =
    "transform 90ms cubic-bezier(0.4, 0, 0.2, 1)";
  const armReleaseTransition =
    "transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)";

  return (
    <span
      aria-hidden
      className={cn("inline-block buddy-breathe align-middle", className)}
      style={{ width: size, height: size, color: tint }}
    >
      <svg
        viewBox="0 0 80 96"
        width={size}
        height={size * (96 / 80)}
        className="block overflow-visible"
        style={{
          // Body squash on press. Stretches wider while shorter —
          // classic squash-and-stretch. Wrapping the whole svg keeps
          // arm origins consistent.
          transform: pressed ? "scale(1.06, 0.94)" : "scale(1, 1)",
          transformOrigin: "40px 56px",
          transition: pressed ? armPressTransition : armReleaseTransition,
        }}
      >
        {/* 头顶笔尖小毛 —— 一缕墨发 */}
        <path
          d="M40 6c-2 4-3 7-2 10 1 2 4 3 5 1 2-3 1-7-3-11z"
          fill="currentColor"
        />

        {/* LEFT arm — flies left + up on press */}
        <g
          style={{
            transformOrigin: "20px 58px",
            transform: pressed
              ? "translate(-14px, -4px) rotate(-22deg)"
              : "translate(0, 0) rotate(0deg)",
            transition: pressed ? armPressTransition : armReleaseTransition,
          }}
        >
          <path
            d="M14 56c-3 4-5 8-4 12 1 3 4 4 6 2 2-3 2-7 1-13z"
            fill="currentColor"
          />
        </g>

        {/* RIGHT arm — flies right + up on press (combines with wave). */}
        <g
          style={{
            transformOrigin: "62px 56px",
            transform: pressed
              ? "translate(14px, -4px) rotate(22deg)"
              : waving
                ? "rotate(-18deg)"
                : "rotate(0deg)",
            transition: pressed ? armPressTransition : armReleaseTransition,
          }}
          className={waving && !pressed ? "buddy-wave" : ""}
        >
          <path
            d="M66 54c4 2 7 5 8 9 1 3-1 5-4 5-3 0-6-3-9-9z"
            fill="currentColor"
          />
        </g>

        {/* 墨团本体 */}
        <path
          d="M40 16c12 0 22 6 26 16 4 10 0 22-8 30-7 6-15 8-22 6-10-2-19-10-21-21-2-10 3-22 12-27 4-2 8-4 13-4z"
          fill="currentColor"
        />

        {/* 飞白墨星 */}
        <circle cx="14" cy="44" r="1.8" fill="currentColor" opacity="0.55" />
        <circle cx="64" cy="22" r="1.3" fill="currentColor" opacity="0.45" />
        <circle cx="60" cy="64" r="2" fill="currentColor" opacity="0.5" />

        {/* 红润腮 —— happy 时显示 */}
        {(mood === "happy" || mood === "wave") && (
          <>
            <ellipse cx="22" cy="50" rx="3.6" ry="2.2" fill="var(--apricot)" opacity="0.7" />
            <ellipse cx="56" cy="50" rx="3.6" ry="2.2" fill="var(--apricot)" opacity="0.7" />
          </>
        )}

        {/* 眼睛 —— 背景色挖空 */}
        {eyeOpenL ? (
          <circle cx="30" cy="42" r="3.2" fill="var(--background)" />
        ) : (
          <rect x="26" y="41.4" width="8" height="1.6" rx="0.8" fill="var(--background)" />
        )}
        {eyeOpenR ? (
          <circle cx="50" cy="42" r="3.2" fill="var(--background)" />
        ) : (
          <rect x="46" y="41.4" width="8" height="1.6" rx="0.8" fill="var(--background)" />
        )}
        {/* 眼神高光 */}
        {eyeOpenL && <circle cx="31" cy="41" r="0.9" fill="currentColor" opacity="0.9" />}
        {eyeOpenR && <circle cx="51" cy="41" r="0.9" fill="currentColor" opacity="0.9" />}

        {/* happy 时眼下两道笑纹 */}
        {(mood === "happy" || mood === "wave") && (
          <>
            <path d="M26 50c1.5 1.4 4.5 1.4 6 0" stroke="var(--background)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            <path d="M46 50c1.5 1.4 4.5 1.4 6 0" stroke="var(--background)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          </>
        )}

        {/* Press: a tiny "O" mouth — Mò Mò reacts to being touched */}
        {pressed && (
          <ellipse
            cx="40"
            cy="54"
            rx="3"
            ry="2.4"
            fill="var(--background)"
            opacity="0.9"
          />
        )}
      </svg>
    </span>
  );
}
