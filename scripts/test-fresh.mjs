import { webkit } from "playwright";
const b = await webkit.launch();
const ctx = await b.newContext(); // NO seed — fresh user, like a real browser
const p = await ctx.newPage();
const errs = [];
const warns = [];
const requests = [];
p.on("console", e => {
  if (e.type()==="error") errs.push(e.text());
  if (e.type()==="warning") warns.push(e.text());
});
p.on("pageerror", e => errs.push("PAGEERROR: " + e.message));
p.on("requestfailed", r => requests.push(`FAIL ${r.url()} - ${r.failure()?.errorText}`));
p.on("response", r => {
  if (r.status() >= 400) requests.push(`${r.status()} ${r.url()}`);
});

await p.goto("http://localhost:3000/today", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(2000);

// Check if React hydrated
const hydrated = await p.evaluate(() => {
  // React 19 marks hydrated elements with __reactFiber$ prefix on key
  const root = document.querySelector('main') || document.body;
  const hasFiber = Object.keys(root).some(k => k.startsWith('__reactFiber'));
  return hasFiber;
});
console.log("React hydrated:", hydrated);

// Try clicking Switch HSK
const before = p.url();
console.log("\nClicking 'Switch'...");
try {
  await p.click('button:has-text("Switch")', { timeout: 4000 });
  await p.waitForTimeout(800);
  const modal = await p.evaluate(() => !!document.querySelector('[role="dialog"]'));
  console.log("Modal opened:", modal);
} catch (e) { console.log("CLICK FAILED:", e.message.split('\n')[0]); }

console.log("\n--- console errors ---");
console.log(errs.length ? errs.slice(0,15).join("\n") : "(none)");
console.log("\n--- console warnings (first 5) ---");
console.log(warns.length ? warns.slice(0,5).join("\n") : "(none)");
console.log("\n--- failed requests ---");
console.log(requests.length ? requests.slice(0,10).join("\n") : "(none)");

await b.close();
