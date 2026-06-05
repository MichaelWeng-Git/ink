// Snap /today only — the new Stripe/Apple-style hero. Captures three views:
//   1. Desktop hero (top of page)
//   2. Desktop scrolled below the fold (path section)
//   3. Mobile hero
import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";

const OUT = "/tmp/ink-snaps";
mkdirSync(OUT, { recursive: true });

const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({
    goal: 'curiosity', minutesPerDay: 10, startingLevel: 'hsk2plus',
    displayName: 'Demo', completedAt: Date.now()
  }));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: Date.now() }));
`;

const browser = await chromium.launch();

// 1 + 2: desktop
const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await desk.addInitScript(SEED);
const dp = await desk.newPage();
await dp.goto("http://localhost:3000/today", { waitUntil: "networkidle", timeout: 30_000 });
await dp.waitForTimeout(1200);
await dp.screenshot({ path: `${OUT}/desktop-today.png` });
console.log("desktop-today.png");
// Scroll down past the hero
await dp.evaluate(() => window.scrollTo({ top: window.innerHeight * 0.95, behavior: "instant" }));
await dp.waitForTimeout(400);
await dp.screenshot({ path: `${OUT}/desktop-today-scrolled.png` });
console.log("desktop-today-scrolled.png");
await dp.close();
await desk.close();

// 3: mobile
const mob = await browser.newContext({ ...devices["iPhone 13"] });
await mob.addInitScript(SEED);
const mp = await mob.newPage();
await mp.goto("http://localhost:3000/today", { waitUntil: "networkidle", timeout: 30_000 });
await mp.waitForTimeout(1200);
await mp.screenshot({ path: `${OUT}/mobile-today.png` });
console.log("mobile-today.png");
await mp.close();
await mob.close();

await browser.close();
console.log(`\n→ ${OUT}/`);
