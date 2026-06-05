import { chromium } from "playwright";
const now = Date.now(); const day = 86400000;
const prog = { words:{}, lessons:{}, quizzes:{}, activity:{}, mistakes:{
  "你好":{misses:2,recoveries:0,lastMiss:now},"学习":{misses:1,recoveries:0,lastMiss:now-day},
  "吃饭":{misses:3,recoveries:0,lastMiss:now-day},"什么":{misses:1,recoveries:0,lastMiss:now-2*day}
}};
const SEED = `
  localStorage.setItem('ink.onboarding.v1', JSON.stringify({goal:'curiosity',minutesPerDay:10,startingLevel:'hsk2plus',displayName:'Demo',completedAt:${now}}));
  localStorage.setItem('ink.placement.v1', JSON.stringify({ unlocked: 1, ts: ${now} }));
  localStorage.setItem('mandarin.progress.v1', ${JSON.stringify(JSON.stringify(prog))});
`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport:{width:1440,height:900}, deviceScaleFactor:2 });
await ctx.addInitScript(SEED);
const p = await ctx.newPage();
await p.goto("http://localhost:3000/mistakes", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(900);
await p.screenshot({ path:"/tmp/ink-snaps/desktop-mistakes.png" });
console.log("done");
await b.close();
