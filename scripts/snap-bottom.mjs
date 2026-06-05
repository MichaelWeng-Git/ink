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
await p.goto("http://localhost:3000/game", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(900);
// scroll to bottom so the nav capsule is in frame with what's around it
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await p.waitForTimeout(400);
await p.screenshot({ path:"/tmp/ink-snaps/mobile-game-bottom.png" });
// inspect what fixed elements are at the bottom
const info = await p.evaluate(() => {
  const els = [...document.querySelectorAll("*")].filter(el => {
    const cs = getComputedStyle(el);
    return cs.position === "fixed";
  }).map(el => {
    const r = el.getBoundingClientRect();
    return {
      tag: el.tagName,
      cls: (el.getAttribute("class")||"").slice(0,80),
      bottom: Math.round(window.innerHeight - r.bottom),
      h: Math.round(r.height),
      w: Math.round(r.width),
      shadow: getComputedStyle(el).boxShadow.slice(0,100),
    };
  }).filter(x => x.bottom < 200);
  return els;
});
console.log("FIXED BOTTOM ELEMENTS:", JSON.stringify(info, null, 2));
await b.close();
