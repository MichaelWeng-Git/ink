// Second-pass sweep: tighten the negative spread on every drop shadow
// so its horizontal edges fade out instead of terminating in a visible
// rectangle.
//
// The first sweep (soften-shadows.mjs) fixed the worst case — `0 Npx 0`
// hard ledges. But many surviving shadows look like:
//
//   0 18px 36px -10px rgba(...)
//
// Here the negative spread (−10) is only ~28% of the blur (36). On a
// phone, when the card wraps next to a contrasting background, you can
// see the shadow as a sharp horizontal bar where the blur tapers. The
// fix: spread should be at least −blur/3, so the shadow fades to zero
// at the card's horizontal edges instead of bleeding sideways.
//
// Rule applied per shadow term `Xpx Ypx Bpx [Spx] COLOR`:
//   • If blur B < 4px → leave alone (it's a hairline, not an elevation)
//   • If inset → leave alone
//   • Required spread = −ceil(B / 3)
//   • If no spread present → insert required spread
//   • If existing spread S > required (i.e. less negative) → replace
//   • Otherwise leave alone
//
// We deliberately don't touch trailing-shadow stacks below the first
// because secondary shadows are usually intentional accents.
//
// Run:  node scripts/tighten-shadow-spreads.mjs

import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = [
  "/Users/michael/chinese-learn/components",
  "/Users/michael/chinese-learn/app",
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

// Split a comma-separated CSS list on top-level commas only (don't break
// color-mix(...), rgba(...), etc).
function splitTopLevel(value) {
  const out = [];
  let depth = 0, start = 0;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "," && depth === 0) {
      out.push(value.slice(start, i));
      start = i + 1;
    }
  }
  out.push(value.slice(start));
  return out;
}

// Tokenize a single shadow term into [tokens], respecting parens.
function tokenize(term) {
  const tokens = [];
  let buf = "", depth = 0;
  for (let i = 0; i < term.length; i++) {
    const c = term[i];
    if (c === "(") { depth++; buf += c; }
    else if (c === ")") { depth--; buf += c; }
    else if (/\s/.test(c) && depth === 0) {
      if (buf) { tokens.push(buf); buf = ""; }
    } else {
      buf += c;
    }
  }
  if (buf) tokens.push(buf);
  return tokens;
}

// Is this token a length (e.g. "0", "12px", "-4px")?
function isLength(t) {
  return /^-?\d+(\.\d+)?(px|rem|em)?$/.test(t);
}

function parsePx(t) {
  const m = t.match(/^(-?\d+(?:\.\d+)?)(px)?$/);
  return m ? parseFloat(m[1]) : null;
}

// Tighten one shadow term. Returns null if no change.
function tightenTerm(rawTerm) {
  const term = rawTerm.trim();
  if (!term) return null;
  if (/^inset\b/i.test(term)) return null; // skip inset shadows

  const tokens = tokenize(term);
  // Find leading length tokens — the offset/blur/spread.
  let lenCount = 0;
  while (lenCount < tokens.length && isLength(tokens[lenCount])) lenCount++;
  if (lenCount < 3) return null; // need at least X Y Blur to be a drop shadow

  const xRaw = tokens[0];
  const yRaw = tokens[1];
  const bRaw = tokens[2];
  const sRaw = lenCount >= 4 ? tokens[3] : null;
  const rest = tokens.slice(lenCount);
  if (rest.length === 0) return null; // no color → unsafe to rewrite

  const blur = parsePx(bRaw);
  if (blur === null || blur < 4) return null; // hairline, skip

  const required = -Math.ceil(blur / 3);
  const existing = sRaw === null ? 0 : parsePx(sRaw);
  if (existing === null) return null;
  if (existing <= required) return null; // already tight enough

  const newSpread = `${required}px`;
  const headTokens = sRaw === null
    ? [xRaw, yRaw, bRaw, newSpread]
    : [xRaw, yRaw, bRaw, newSpread];
  const newTerm = [...headTokens, ...rest].join(" ");
  return newTerm;
}

function tightenShadowValue(value) {
  const parts = splitTopLevel(value);
  let changed = false;
  const out = parts.map((t) => {
    const tightened = tightenTerm(t);
    if (tightened !== null && tightened !== t.trim()) {
      changed = true;
      return tightened;
    }
    return t.trim();
  });
  return changed ? out.join(", ") : null;
}

function processFile(path) {
  const src = readFileSync(path, "utf8");
  let out = src;
  let changed = false;

  // `boxShadow: "..."` / `boxShadow: '...'`
  out = out.replace(
    /boxShadow:\s*(["'])((?:\\.|(?!\1).)*?)\1/g,
    (full, quote, value) => {
      const tight = tightenShadowValue(value);
      if (tight && tight !== value) { changed = true; return `boxShadow: ${quote}${tight}${quote}`; }
      return full;
    },
  );

  // `boxShadow: \`...\`` template literals — only safe if no interp.
  out = out.replace(
    /boxShadow:\s*`([^`$]+)`/g,
    (full, value) => {
      const tight = tightenShadowValue(value);
      if (tight && tight !== value) { changed = true; return `boxShadow: \`${tight}\``; }
      return full;
    },
  );

  // Template literals with ${} interpolation — only tighten if the term
  // is fully literal up to its color slot. We process each term that
  // does NOT contain ${} and leave dynamic terms alone.
  out = out.replace(
    /boxShadow:\s*`([^`]+)`/g,
    (full, value) => {
      if (!value.includes("${")) return full; // handled above
      const parts = splitTopLevel(value);
      let local = false;
      const newParts = parts.map((t) => {
        if (t.includes("${")) return t.trim();
        const tightened = tightenTerm(t);
        if (tightened !== null && tightened !== t.trim()) {
          local = true;
          return tightened;
        }
        return t.trim();
      });
      if (!local) return full;
      changed = true;
      return `boxShadow: \`${newParts.join(", ")}\``;
    },
  );

  if (changed) {
    writeFileSync(path, out);
    return true;
  }
  return false;
}

const files = ROOTS.flatMap((r) => walk(r));
let count = 0;
for (const f of files) {
  if (processFile(f)) {
    console.log("✓", f.replace("/Users/michael/chinese-learn/", ""));
    count++;
  }
}
console.log(`\n${count} files tightened.`);
