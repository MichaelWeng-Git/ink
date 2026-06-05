// Snap the new landing hero + restored /today. Marketing page uses
// fresh localStorage (no onboarding) so it doesn't redirect.
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = "/tmp/ink-snaps";
mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:3000";

const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({
    goal: 'curiosity', minutesPerDay: 10, startingLevel: 'hsk2plus',
    displayName: 'Demo', completedAt: Date.now()
  }));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: Date.now() }));
`;

const browser = await chromium.launch();

// --- Landing page: don't seed onboarding (it'd redirect to /today)
const landingCtx = await browser.newContext({
  viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2,
});
const lp = await landingCtx.newPage();
await lp.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 30_000 });
await lp.waitForTimeout(1200);
await lp.screenshot({ path: `${OUT}/landing.png` });
console.log("landing.png");
await lp.evaluate(() => window.scrollTo({ top: window.innerHeight * 0.95, behavior: "instant" }));
await lp.waitForTimeout(400);
await lp.screenshot({ path: `${OUT}/landing-scrolled.png` });
console.log("landing-scrolled.png");
await lp.close();
await landingCtx.close();

// --- Landing mobile
const landingMob = await browser.newContext({ ...devices["iPhone 13"] });
const lm = await landingMob.newPage();
await lm.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 30_000 });
await lm.waitForTimeout(1200);
await lm.screenshot({ path: `${OUT}/landing-mobile.png` });
console.log("landing-mobile.png");
await lm.close();
await landingMob.close();

// --- /today restored: seed onboarding
const todayCtx = await browser.newContext({
  viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2,
});
await todayCtx.addInitScript(SEED);
const tp = await todayCtx.newPage();
await tp.goto(`${BASE}/today`, { waitUntil: "networkidle", timeout: 30_000 });
await tp.waitForTimeout(1200);
await tp.screenshot({ path: `${OUT}/desktop-today.png` });
console.log("desktop-today.png");
await tp.close();
await todayCtx.close();

await browser.close();
console.log(`\n→ ${OUT}/`);
