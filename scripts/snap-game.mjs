import { chromium, devices } from "playwright";
const now = Date.now();
const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({goal:'curiosity',minutesPerDay:10,startingLevel:'hsk2plus',displayName:'Demo',completedAt:${now}}));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: ${now} }));
`;
const b = await chromium.launch();
// mobile
const m = await b.newContext({ ...devices["iPhone 13"] });
await m.addInitScript(SEED);
const mp = await m.newPage();
await mp.goto("http://localhost:3000/game", { waitUntil:"networkidle", timeout:30000 });
await mp.waitForTimeout(900);
await mp.screenshot({ path:"/tmp/ink-snaps/mobile-game.png" });
console.log("mobile done");
await b.close();
