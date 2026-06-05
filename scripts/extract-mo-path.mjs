// Extract the SVG path for 墨 from MaShanZheng-Regular.ttf.
// Outputs a JSON object {path, viewBox} that we can paste into a
// React component. One-time use — output is committed.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import opentype from "opentype.js";

const ttfPath = resolve(process.cwd(), "public/fonts/MaShanZheng-Regular.ttf");
const buf = readFileSync(ttfPath);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

const glyph = font.charToGlyph("墨");
const size = 1000;
const baseline = size * 0.85;
const path = glyph.getPath(0, baseline, size);
const data = path.toPathData(3);

// Compute a tight viewBox from the bounding box.
const bb = glyph.getBoundingBox();
const scale = size / font.unitsPerEm;
const x0 = bb.x1 * scale;
const y0 = baseline - bb.y2 * scale;
const w = (bb.x2 - bb.x1) * scale;
const h = (bb.y2 - bb.y1) * scale;

console.log(JSON.stringify({
  path: data,
  viewBox: `${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`,
  bbox: { x0, y0, w, h },
}, null, 2));
