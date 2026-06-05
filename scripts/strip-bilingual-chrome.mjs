// One-shot sweep: strip `中文 · English` bilingual labels from UI chrome
// (buttons, nav items, settings sections, eyebrow tags, status text).
//
// Rationale: the user found 69+ of these scattered across the app and it
// reads as visual noise — every button is "开始 · Start", every section
// is "账户 · Account". For a Chinese-learning app, lesson CONTENT should
// be in Chinese, but UI chrome should pick one language and stick with
// it. We're keeping the English half because scan-speed for nav/actions
// is what dominates UX, not vocabulary exposure.
//
// PATTERN: `中文 · English`
//   - Chinese side: 1-8 hanzi (optionally with a space) + word characters
//   - English side: starts with a CAPITAL letter (rules out "60 秒 · solo"
//     and "HSK 1 · 词义" which are composition, not translation pairs)
//   - Both inside JS strings ("..." or '...' or `...`) AND raw JSX text
//
// SAFE-LIST: things to leave alone
//   - "HSK <n> · <Chinese>" — Chinese after the dot, not English
//   - "<Chinese> · <Chinese>" — both Chinese
//   - "<X> · <lowercase>" — composition (size/time/category), not bilingual
//   - URL paths, file paths, anything with `/` adjacent
//
// USAGE:
//   node scripts/strip-bilingual-chrome.mjs --dry   # preview only
//   node scripts/strip-bilingual-chrome.mjs         # apply

import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = [
  "/Users/michael/chinese-learn/components",
  "/Users/michael/chinese-learn/app",
];

const DRY = process.argv.includes("--dry");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

// Match `<chinese>(<optional space + more chinese>)? · <Capital><english tail>`
// inside any context. Chinese class is the BMP CJK Unified range.
// English tail allows letters, spaces, digits, common punctuation EXCEPT
// `·` (avoid eating chained labels) and quotes/braces.
const ZH = "[\\u4e00-\\u9fff]";
const PATTERN = new RegExp(
  // Optional leading hanzi-group with possible space-separated continuation,
  // then ` · `, then a Capital-led English phrase.
  `(${ZH}{1,8}(?:\\s${ZH}{1,8})?)\\s·\\s([A-Z][A-Za-z][A-Za-z0-9 '\\-!?…—.]{0,60}?)(?=["'\`<.,!?\\n)}\\]]|$)`,
  "g",
);

function processFile(path) {
  const src = readFileSync(path, "utf8");
  const matches = [];
  const newSrc = src.replace(PATTERN, (full, zh, en, offset) => {
    // Safety: skip if surrounding chars suggest this is a composition,
    // not a translation pair (e.g. "HSK 1 · 词义" — we want to keep that).
    // Already handled by the English-must-be-Capital rule, but double-check.
    if (!/^[A-Z]/.test(en)) return full;
    matches.push({ from: full, to: en, offset });
    return en;
  });
  return { src, newSrc, matches };
}

const files = ROOTS.flatMap((r) => walk(r));
let totalMatches = 0;
let touchedFiles = 0;

for (const f of files) {
  const { src, newSrc, matches } = processFile(f);
  if (matches.length === 0) continue;
  touchedFiles++;
  totalMatches += matches.length;
  const rel = f.replace("/Users/michael/chinese-learn/", "");
  console.log(`\n— ${rel} (${matches.length})`);
  for (const m of matches) {
    const before = m.from.length > 60 ? m.from.slice(0, 60) + "…" : m.from;
    const after = m.to.length > 60 ? m.to.slice(0, 60) + "…" : m.to;
    console.log(`  "${before}"  →  "${after}"`);
  }
  if (!DRY) writeFileSync(f, newSrc);
}

console.log(
  `\n${DRY ? "[DRY-RUN] " : ""}${totalMatches} substitutions across ${touchedFiles} files.`,
);
