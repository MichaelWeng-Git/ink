// Snap key pages of the running localhost:3000 app for visual review.
// Usage: node scripts/snap.mjs
//
// Writes PNGs to /tmp/ink-snaps/ — both desktop (1440x900) and mobile
// (390x844, iPhone 15). The grid of pages covers the surfaces the user
// is most likely to want a redesign on.
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:3000";
const OUT = "/tmp/ink-snaps";
mkdirSync(OUT, { recursive: true });

const pages = [
  { name: "today",           path: "/today" },
  { name: "game",            path: "/game" },
  { name: "word-dragon",     path: "/game/word-dragon" },
  { name: "tone-sleuth",     path: "/game/tone-sleuth" },
  { name: "idiom-fill",      path: "/game/idiom-fill" },
  { name: "duel",            path: "/duel" },
  { name: "momo",            path: "/momo" },
  { name: "work",            path: "/work" },
  { name: "practice",        path: "/practice" },
  { name: "mistakes",        path: "/mistakes" },
  { name: "profile",         path: "/profile" },
];

const browser = await chromium.launch();

// Seed localStorage so the app skips onboarding + has a plausible
// placement (HSK 3, demo name) so we capture the real product, not the
// first-run flow.
const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({
    goal: 'curiosity',
    minutesPerDay: 10,
    startingLevel: 'hsk2plus',
    displayName: 'Demo',
    completedAt: Date.now()
  }));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: Date.now() }));
`;

// Desktop
const desktopCtx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
await desktopCtx.addInitScript(SEED);
for (const p of pages) {
  const page = await desktopCtx.newPage();
  try {
    await page.goto(`${BASE}${p.path}`, { waitUntil: "networkidle", timeout: 20_000 });
    await page.waitForTimeout(800); // settle animations
    await page.screenshot({ path: `${OUT}/desktop-${p.name}.png`, fullPage: false });
    console.log(`desktop-${p.name}.png`);
  } catch (e) {
    console.error(`desktop ${p.name} failed:`, e.message);
  } finally {
    await page.close();
  }
}
await desktopCtx.close();

// Mobile — iPhone 15-ish
const mobileCtx = await browser.newContext({
  ...devices["iPhone 13"],
});
await mobileCtx.addInitScript(SEED);
for (const p of pages) {
  const page = await mobileCtx.newPage();
  try {
    await page.goto(`${BASE}${p.path}`, { waitUntil: "networkidle", timeout: 20_000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/mobile-${p.name}.png`, fullPage: false });
    console.log(`mobile-${p.name}.png`);
  } catch (e) {
    console.error(`mobile ${p.name} failed:`, e.message);
  } finally {
    await page.close();
  }
}
await mobileCtx.close();

await browser.close();
console.log(`\n→ ${OUT}/`);
