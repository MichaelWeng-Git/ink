import { chromium, devices } from "playwright";
const now = Date.now(); const day = 86400000;
const mistakes = {
  "ni":{misses:2,recoveries:0,lastMiss:now},
  "hao":{misses:1,recoveries:0,lastMiss:now-day},
  "chi":{misses:3,recoveries:0,lastMiss:now-day},
  "xue":{misses:1,recoveries:0,lastMiss:now-2*day},
  "qing":{misses:1,recoveries:0,lastMiss:now-4*day}
};
const prog = { words:{}, lessons:{}, quizzes:{}, activity:{}, mistakes };
const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({goal:'curiosity',minutesPerDay:10,startingLevel:'hsk2plus',displayName:'Demo',completedAt:${now}}));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 3, ts: ${now} }));
  localStorage.setItem('mandarin.progress.v1', ${JSON.stringify(JSON.stringify(prog))});
`;
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices["iPhone 13"] });
await ctx.addInitScript(SEED);
const p = await ctx.newPage();
await p.goto("http://localhost:3000/practice", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(1000);
await p.screenshot({ path:"/tmp/ink-snaps/mobile-practice.png" });
console.log("done");
await b.close();
