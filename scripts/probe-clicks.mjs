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

for (const url of ["/today", "/game", "/practice", "/mistakes"]) {
  await p.goto(`http://localhost:3000${url}`, { waitUntil:"networkidle", timeout:15000 });
  await p.waitForTimeout(500);
  // probe topmost element at multiple viewport points
  const probe = await p.evaluate(() => {
    const points = [
      ["center-hero", 195, 150],   // hero area
      ["center-mid", 195, 400],    // middle content
      ["bottom-tab-area", 100, 800], // near bottom nav (above home indicator)
    ];
    return points.map(([label, x, y]) => {
      const el = document.elementFromPoint(x, y);
      if (!el) return [label, "(none)"];
      const tag = el.tagName;
      const cls = (el.className || "").toString().slice(0,60);
      const text = (el.textContent || "").trim().slice(0,30);
      // walk up to find if there's a link/button ancestor
      let n = el;
      let clickable = null;
      while (n && n !== document.body) {
        if (n.tagName === "A" || n.tagName === "BUTTON" || n.getAttribute("role") === "button") {
          clickable = n.tagName + " " + (n.textContent||"").trim().slice(0,25);
          break;
        }
        n = n.parentElement;
      }
      return [label, `${tag}.${cls.slice(0,30)} "${text}"`, clickable || "no clickable ancestor"];
    });
  });
  console.log(`\n[${url}]`);
  probe.forEach(r => console.log(" ", r));
}
await b.close();
