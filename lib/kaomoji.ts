// Cute kaomoji (颜文字) — the Apple-keyboard kind. Mò Mò uses these to
// decorate replies / empty states / celebrations.
//
// Pulled together from the most-loved Japanese internet faces over the last
// 25 years. Curated for "soft & gentle," not "loud manga."

export type KaomojiKind =
  | "happy"
  | "proud"
  | "shy"
  | "sleepy"
  | "curious"
  | "thinking"
  | "surprised"
  | "gentle"
  | "celebrate"
  | "study"
  | "wave"
  | "sigh"
  | "love";

export const KAOMOJI: Record<KaomojiKind, string[]> = {
  happy: [
    "(˶ᵔ ᵕ ᵔ˶)",
    "(◕‿◕)",
    "(◍•ᴗ•◍)",
    "(´｡• ᵕ •｡`)",
    "( ´ ▽ ` )",
    "(„• ֊ •„)",
    "ʕ•ᴥ•ʔ",
  ],
  proud: [
    "(•̀ᴗ•́)و",
    "(￣^￣)ゞ",
    "(•̀ᴗ•́)ง",
    "(˶• ᴗ •˶)✧",
    "ᕦ(ò_óˇ)ᕤ",
  ],
  shy: [
    "(ㅅ´ ˘ `)",
    "(´• ᵕ •`)*",
    "(／////ω/////＼)",
    "(˶ˆ ᵕ ˆ˵)",
    "(⸝⸝⸝ᵒ̴̶̷᷄ᗨᵒ̴̶̷᷅⸝⸝⸝)",
  ],
  sleepy: [
    "(´-ω-)",
    "(｡-ω-)zzz",
    "(˘ω˘)",
    "( ⁰⊖⁰)",
    "(¯⌣¯)",
  ],
  curious: [
    "(´･ω･`)?",
    "( •_•)?",
    "(◔‿◔)",
    "(◐‿◑)",
    "( ´◔ ω◔`)",
  ],
  thinking: [
    "(´･_･`)",
    "(¬‿¬)",
    "(˘･_･˘)",
    "(◔_◔)",
    "(•_•) ✎",
  ],
  surprised: [
    "(°ロ°)",
    "(⊙_⊙)",
    "(◉_◉)",
    "Σ(°ロ°)",
    "(⊙o⊙)",
  ],
  gentle: [
    "(*´ω`*)",
    "(´• ᵕ •`)",
    "(˶ᵔ ᵕ ᵔ˶)",
    "(„ᵕᴗᵕ„)",
    "( ◜‿◝ )",
  ],
  celebrate: [
    "٩(◕‿◕)۶",
    "ヾ(＾ ∇ ＾)",
    "✧٩(•́⌄•́๑)",
    "ヾ(•ω•`)o",
    "٩(˃̶͈̀ ᗨ ˂̶͈́)و",
    "(★ᴗ★)",
  ],
  study: [
    "(•_•) ✎",
    "(◐‿◑)",
    "ฅ^•ﻌ•^ฅ",
    "(´◡`)",
  ],
  wave: [
    "(•◡•)/",
    "ヾ(•ω•`)o",
    "( ´ ▽ ` )ﾉ",
    "(*ﾟ▽ﾟ*)ﾉ",
    "(/^▽^)/",
  ],
  sigh: [
    "(´-ω-`)",
    "( ´_ゝ`)",
    "(´-_-`)",
    "(⌣́_⌣̀)",
  ],
  love: [
    "(´｡• ᵕ •｡`) ♡",
    "(˶ᵔ ᵕ ᵔ˶)♡",
    "(´ ˘ `*)♡",
    "(˃ ᵕ ˂ )♡",
    "♡(˃͈ દ ˂͈ ༶ )",
  ],
};

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Stable pick: same seed → same face. Use day strings, achievement ids, etc.
 * as seeds when you want the face to feel consistent (today's mood face
 * shouldn't reshuffle on every keystroke).
 */
export function pickKaomoji(kind: KaomojiKind, seed?: string | number): string {
  const pool = KAOMOJI[kind];
  if (!pool || pool.length === 0) return "";
  const s = seed === undefined ? Math.random().toString() : String(seed);
  return pool[hash(s) % pool.length];
}

/** Random pick (no seed) — for one-shot interactions. */
export function randomKaomoji(kind: KaomojiKind): string {
  const pool = KAOMOJI[kind];
  return pool[Math.floor(Math.random() * pool.length)];
}
