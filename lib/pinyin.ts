// Detect tone of a single pinyin syllable from its tone mark.
// Returns 1-5 where 5 is neutral.
const TONE_MAP: Record<string, 1 | 2 | 3 | 4> = {
  ā: 1, ē: 1, ī: 1, ō: 1, ū: 1, ǖ: 1,
  á: 2, é: 2, í: 2, ó: 2, ú: 2, ǘ: 2,
  ǎ: 3, ě: 3, ǐ: 3, ǒ: 3, ǔ: 3, ǚ: 3,
  à: 4, è: 4, ì: 4, ò: 4, ù: 4, ǜ: 4,
};

export type Tone = 1 | 2 | 3 | 4 | 5;

export function detectTone(syllable: string): Tone {
  for (const ch of syllable) {
    const t = TONE_MAP[ch];
    if (t) return t;
  }
  return 5;
}

export function toneColor(tone: Tone): string {
  return `var(--tone-${tone})`;
}

// Split "nǐ hǎo" into [{syllable, tone}, ...]
export function splitPinyin(pinyin: string): { syllable: string; tone: Tone }[] {
  return pinyin
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => ({ syllable: s, tone: detectTone(s) }));
}

// ----- Tone-bending: rewrite a syllable to a different tone -----
//
// Used by the Tone Sleuth puzzle: take a real syllable like "wǒ" and produce
// "wō" / "wó" / "wò" / "wo" so the user can be asked "is this the tone you
// heard?".

const TONE_VARIANTS: Record<string, [string, string, string, string, string]> = {
  // [neutral, t1, t2, t3, t4]
  a: ["a", "ā", "á", "ǎ", "à"],
  e: ["e", "ē", "é", "ě", "è"],
  i: ["i", "ī", "í", "ǐ", "ì"],
  o: ["o", "ō", "ó", "ǒ", "ò"],
  u: ["u", "ū", "ú", "ǔ", "ù"],
  ü: ["ü", "ǖ", "ǘ", "ǚ", "ǜ"],
};

const BASE_VOWEL: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  for (const [base, variants] of Object.entries(TONE_VARIANTS)) {
    for (const v of variants) out[v] = base;
    out[base] = base;
  }
  return out;
})();

function findToneBearingIndex(syllable: string): number {
  // 1. If a vowel already carries a mark, use that position.
  for (let i = 0; i < syllable.length; i++) {
    if (TONE_MAP[syllable[i]]) return i;
  }
  // 2. Otherwise apply pinyin placement rules: a > o > e first; then in
  //    "iu" / "ui" the last vowel; otherwise the last vowel of any kind.
  const a = syllable.indexOf("a");
  if (a >= 0) return a;
  const o = syllable.indexOf("o");
  if (o >= 0) return o;
  const e = syllable.indexOf("e");
  if (e >= 0) return e;
  for (let i = syllable.length - 1; i >= 0; i--) {
    if (BASE_VOWEL[syllable[i]]) return i;
  }
  return -1;
}

export function setTone(syllable: string, tone: Tone): string {
  const idx = findToneBearingIndex(syllable);
  if (idx < 0) return syllable;
  const base = BASE_VOWEL[syllable[idx]];
  if (!base) return syllable;
  const variants = TONE_VARIANTS[base];
  const newChar = tone === 5 ? variants[0] : variants[tone];
  return syllable.slice(0, idx) + newChar + syllable.slice(idx + 1);
}

// Pick a tone that's different from `current`. Always returns 1..4 (skipping
// neutral, which sounds too close to others for a sleuth puzzle).
export function pickDifferentTone(current: Tone, rng: () => number = Math.random): Tone {
  const options: Tone[] = [1, 2, 3, 4];
  const filtered = options.filter((t) => t !== current);
  return filtered[Math.floor(rng() * filtered.length)] ?? options[0];
}
