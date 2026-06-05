import { chromium, devices } from "playwright";
const now = Date.now();
const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({goal:'curiosity',minutesPerDay:10,startingLevel:'hsk2plus',displayName:'Demo',completedAt:${now}}));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: ${now} }));
`;
const b = await chromium.launch();
const m = await b.newContext({ ...devices["iPhone 13"] });
await m.addInitScript(SEED);
const p = await m.newPage();
const errs = [];
p.on("console", e => { if (e.type()==="error") errs.push(e.text()); });
p.on("pageerror", e => errs.push("PAGE: " + e.message));
await p.goto("http://localhost:3000/duel", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(1200);
await p.screenshot({ path:"/tmp/ink-snaps/mobile-duel-lobby.png", fullPage: false });
console.log("lobby snapped");
console.log("errors:", errs.length ? errs.join(" | ") : "(none)");
await b.close();
