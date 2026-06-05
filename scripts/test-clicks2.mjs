import { chromium, devices } from "playwright";
const now = Date.now();
const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({goal:'curiosity',minutesPerDay:10,startingLevel:'hsk2plus',displayName:'Demo',completedAt:${now}}));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: ${now} }));
`;
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices["iPhone 13"] });
await ctx.addInitScript(SEED);
const p = await ctx.newPage();
async function go(url) {
  await p.goto(`http://localhost:3000${url}`, { waitUntil:"networkidle", timeout:15000 });
  await p.waitForTimeout(400);
}
async function clickIt(label, sel) {
  const before = p.url();
  try {
    await p.click(sel, { timeout: 3000 });
    await p.waitForTimeout(700);
    const after = p.url();
    console.log(`  ${label}: ${before === after ? "no nav" : `→ ${after.replace('http://localhost:3000','')}`}`);
  } catch { console.log(`  ${label}: NOT FOUND`); }
}

// Re-test the broken flow
await go("/practice");
console.log("[practice → vocab → back]");
await clickIt("Vocab", 'a:has-text("Vocabulary")');
await clickIt("Back (from /words/hsk/3)", 'button:has-text("Back")');

// Also test other sub-pages for back button presence
const subPages = ["/words", "/mistakes", "/profile", "/work", "/write", "/challenge", "/duel", "/momo/diary"];
for (const url of subPages) {
  await go(url);
  const hasBack = await p.evaluate(() => {
    const btns = [...document.querySelectorAll("button, a")];
    return btns.some(el => /←|Back|返回/.test(el.textContent || ""));
  });
  const status = await p.evaluate(() => document.title);
  console.log(`  ${url} (${status.slice(0,30)}): back button ${hasBack ? "✓" : "✗ MISSING"}`);
}

await b.close();
