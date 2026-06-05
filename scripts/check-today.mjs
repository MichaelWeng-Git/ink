// Capture console errors + check clickability on /today
import { chromium } from "playwright";

const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({
    goal:'curiosity',minutesPerDay:10,startingLevel:'hsk2plus',displayName:'Demo',completedAt:Date.now()
  }));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: Date.now() }));
`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(SEED);
const page = await ctx.newPage();

const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));

await page.goto("http://localhost:3000/today", { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(1500);

// Is anything overlaying the hero CTA? hit-test the Start button center.
const probe = await page.evaluate(() => {
  const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
  // What element is at the center-top where the hero CTA should be?
  const el = document.elementFromPoint(720, 200);
  return {
    linkCount: links.length,
    sampleLinks: links.slice(0, 12),
    topElementAt_720_200: el ? `${el.tagName}.${el.className}`.slice(0,120) : "none",
  };
});

console.log("ERRORS:", errors.length ? errors.join("\n") : "(none)");
console.log("PROBE:", JSON.stringify(probe, null, 2));

await browser.close();
