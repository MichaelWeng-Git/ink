import { chromium } from "playwright";
const now = Date.now();
const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({goal:'curiosity',minutesPerDay:10,startingLevel:'hsk2plus',displayName:'Demo',completedAt:${now}}));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: ${now} }));
`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport:{width:1440,height:900} });
await ctx.addInitScript(SEED);
const p = await ctx.newPage();
const errs = [];
p.on("console", m => { if (m.type()==="error") errs.push(m.text()); });
p.on("pageerror", e => errs.push("PAGEERROR: " + e.message));
await p.goto("http://localhost:3000/today", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(800);
console.log("URL after load:", p.url());
console.log("ERRORS on /today:", errs.length ? errs.join("\n  ") : "(none)");
// try clicking the Practice sidebar link
errs.length = 0;
try {
  await p.click('a[href="/practice"]', { timeout: 5000 });
  await p.waitForTimeout(800);
  console.log("URL after clicking Practice:", p.url());
} catch(e) {
  console.log("CLICK FAILED:", e.message);
}
console.log("ERRORS after click:", errs.length ? errs.join("\n  ") : "(none)");
await b.close();
