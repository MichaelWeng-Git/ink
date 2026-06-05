import { webkit, devices } from "playwright";
const now = Date.now();
const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({goal:'curiosity',minutesPerDay:10,startingLevel:'hsk2plus',displayName:'Demo',completedAt:${now}}));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: ${now} }));
`;
const b = await webkit.launch();
const ctx = await b.newContext({ ...devices["iPhone 13"] });
await ctx.addInitScript(SEED);
const p = await ctx.newPage();
const errs = [];
p.on("console", e => { if (e.type()==="error") errs.push(e.text()); });
p.on("pageerror", e => errs.push("PAGE: " + e.message));

console.log("--- /today (WebKit / real iOS Safari engine) ---");
await p.goto("http://localhost:3000/today", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(1000);
console.log("URL:", p.url());

// Try Switch HSK
console.log("\nClicking 'Switch'...");
try {
  await p.click('button:has-text("Switch")', { timeout: 4000 });
  await p.waitForTimeout(600);
  const modal = await p.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log("Modal open:", modal);
} catch (e) { console.log("CLICK FAILED:", e.message.split('\n')[0]); }
await p.keyboard.press("Escape");
await p.waitForTimeout(300);

// Go to /game and try Create
console.log("\nGoing to /game...");
await p.goto("http://localhost:3000/game", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(1000);
console.log("Clicking 'Create'...");
try {
  await p.click('button:has-text("Create")', { timeout: 4000 });
  await p.waitForTimeout(600);
  const modal = await p.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log("Modal open:", modal);
} catch (e) { console.log("CLICK FAILED:", e.message.split('\n')[0]); }

await p.keyboard.press("Escape");
await p.waitForTimeout(300);

// Try tapping a game card
console.log("\nClicking Ranked Duel card...");
const before = p.url();
try {
  await p.click('a:has-text("Ranked Duel")', { timeout: 4000 });
  await p.waitForTimeout(800);
  console.log("URL changed:", p.url() !== before, "→", p.url());
} catch (e) { console.log("CLICK FAILED:", e.message.split('\n')[0]); }

console.log("\n--- ERRORS in WebKit ---");
console.log(errs.length ? errs.slice(0, 10).join("\n") : "(none)");

await b.close();
