// One-time sweep: rewrite hard 3D-ledge box-shadows ("0 Npx 0 COLOR")
// into soft blurred drop-shadows across all .tsx in components/ and app/.
// User asked for all shadows to be soft/outward, never rectangular.
//
// Pattern handled:
//   `0 Npx 0 EXPR`  →  `0 (N+2)px (N*3)px -Npx EXPR`
// e.g. `0 3px 0 var(--cinnabar-deep)` → `0 5px 9px -3px var(--cinnabar-deep)`
//
// Only the leading shadow term gets rewritten; trailing terms (existing
// blurred shadows in a list) are left alone. We preserve the rest of the
// shadow string after the first term.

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

// Rewrite a single "0 Npx 0 EXPR" term to a soft blurred version.
// EXPR can contain parens (e.g. color-mix(...), var(--x)) — we capture
// greedily until either a comma (shadow list separator) or the closing
// quote of the shadow string.
function softenTerm(term) {
  // Match: 0 [whitespace] N px [whitespace] 0 [whitespace] EXPR
  const m = term.match(/^\s*0\s+(\d+)px\s+0\s+(.+?)\s*$/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  if (n < 2 || n > 12) return null; // sanity bound
  const expr = m[2];
  const offset = n + 2;
  const blur = n * 3;
  const spread = -n;
  return `0 ${offset}px ${blur}px ${spread}px ${expr}`;
}

// Soften every "0 Npx 0 EXPR" term in a shadow value (which may be a
// comma-separated list of shadows; we don't split on commas inside
// parens like color-mix(...)).
function softenShadowValue(value) {
  // Split top-level commas (ignore commas inside parens)
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "," && depth === 0) {
      parts.push(value.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(value.slice(start));
  let changed = false;
  const out = parts.map((t) => {
    const soft = softenTerm(t);
    if (soft) { changed = true; return soft; }
    return t.trim();
  });
  return changed ? out.join(", ") : null;
}

// In a file, find any string literal whose CONTENT begins with a hard
// shadow term `0 Npx 0 ...` and soften it. We don't require a leading
// `boxShadow:` because plenty of these live inside ternaries, function
// returns, or local variables (`let shadow = "0 3px 0 var(--border)"`,
// `boxShadow: sel ? "0 2px 0 X" : "0 2px 0 Y"`, etc). The shadow
// grammar (`0 Npx 0 EXPR` with N ≤ 12) is specific enough that this
// pattern matching on bare strings is safe.
function processFile(path) {
  const src = readFileSync(path, "utf8");
  let out = src;
  let changed = false;

  // Double / single quoted string that LOOKS like a shadow value (starts
  // with `0 Npx 0 `). Capture full value, soften, splice back.
  out = out.replace(
    /(["'])(0\s+\d+px\s+0\s+(?:\\.|(?!\1).)*?)\1/g,
    (full, quote, value) => {
      const soft = softenShadowValue(value);
      if (soft && soft !== value) { changed = true; return `${quote}${soft}${quote}`; }
      return full;
    },
  );

  // Backtick template literals — only the no-interpolation case here;
  // template literals with ${} are handled separately to avoid breaking
  // dynamic terms.
  out = out.replace(
    /`(0\s+\d+px\s+0\s+[^`$]*?)`/g,
    (full, value) => {
      const soft = softenShadowValue(value);
      if (soft && soft !== value) { changed = true; return `\`${soft}\``; }
      return full;
    },
  );

  // Template literals where the WHOLE shadow value is `0 Npx 0 ${EXPR}`
  // — the color slot is an interpolation. Common idiom in this codebase
  // (`0 3px 0 ${tint.shadow}`). Rewrite to soft form, keeping the ${}.
  out = out.replace(
    /`0\s+(\d+)px\s+0\s+(\$\{[^}]+\})`/g,
    (full, n, expr) => {
      const N = parseInt(n, 10);
      if (N < 2 || N > 12) return full;
      changed = true;
      return `\`0 ${N + 2}px ${N * 3}px -${N}px ${expr}\``;
    },
  );

  // Template literals starting with `0 Npx 0 ...` where the FIRST term
  // is fully literal (no ${} in it) — soften that first term and leave
  // the rest untouched.
  out = out.replace(
    /`(0\s+\d+px\s+0\s+[^,`$]+)(,\s*[^`]+)?`/g,
    (full, firstTerm, rest) => {
      if (firstTerm.includes("${")) return full;
      const soft = softenTerm(firstTerm);
      if (soft && soft !== firstTerm.trim()) {
        changed = true;
        return `\`${soft}${rest ?? ""}\``;
      }
      return full;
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
console.log(`\n${count} files softened.`);
