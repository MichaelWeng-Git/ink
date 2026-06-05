import { webkit } from "playwright";
const b = await webkit.launch();
const ctx = await b.newContext({ viewport:{width:1440,height:900} });
const p = await ctx.newPage();
const errs = [];
p.on("console", e => { if (e.type()==="error") errs.push(e.text()); });
p.on("pageerror", e => errs.push("PAGEERROR: " + e.message));
await p.goto("http://localhost:3000/today", { waitUntil:"networkidle", timeout:30000 });
await p.waitForTimeout(2000);
await p.screenshot({ path:"/tmp/ink-snaps/desktop-today-fresh.png" });
console.log("URL after load:", p.url());
console.log("title:", await p.title());
// list visible buttons + links
const ui = await p.evaluate(() => {
  const btns = [...document.querySelectorAll('button, a')].map(el => ({
    tag: el.tagName,
    text: (el.textContent || '').trim().slice(0,30),
    visible: el.offsetParent !== null && el.getBoundingClientRect().height > 0,
  })).filter(x => x.visible && x.text);
  return btns.slice(0, 20);
});
console.log("\nVisible buttons/links:");
ui.forEach(b => console.log(`  ${b.tag}: "${b.text}"`));
console.log("\nerrors:", errs.length ? errs.slice(0,5).join("\n") : "(none)");
await b.close();
