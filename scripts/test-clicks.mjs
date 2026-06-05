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
const errs = [];
p.on("console", e => { if (e.type()==="error") errs.push(e.text()); });
p.on("pageerror", e => errs.push("PAGE: " + e.message));

async function go(url, label) {
  await p.goto(`http://localhost:3000${url}`, { waitUntil:"networkidle", timeout:20000 });
  await p.waitForTimeout(600);
  console.log(`\n[${label}] URL: ${p.url()}`);
}

async function clickAndCheck(label, selector) {
  const before = p.url();
  try {
    await p.click(selector, { timeout: 4000 });
    await p.waitForTimeout(800);
    const after = p.url();
    const modalOpen = await p.evaluate(() => !!document.querySelector('[role="dialog"]'));
    console.log(`  ${label}: ${before === after ? "NO NAV" : `→ ${after}`}${modalOpen ? " [MODAL OPEN]" : ""}`);
    return { navigated: before !== after, modalOpen };
  } catch (e) {
    console.log(`  ${label}: CLICK FAILED - ${e.message.split('\n')[0]}`);
    return { navigated: false, modalOpen: false };
  }
}

// Test 1: /today — Switch HSK button
await go("/today", "TODAY");
await clickAndCheck("Switch HSK button", 'button:has-text("Switch")');

// close modal if open (Escape)
await p.keyboard.press("Escape");
await p.waitForTimeout(300);

// Test 2: /game — Create button (in Play hero)
await go("/game", "GAME");
await clickAndCheck("Create button", 'button:has-text("Create"):visible');
await p.keyboard.press("Escape");
await p.waitForTimeout(300);

// Test 3: /game — Join button
await go("/game", "GAME again");
await clickAndCheck("Join button", 'button:has-text("Join"):visible');
await p.keyboard.press("Escape");
await p.waitForTimeout(300);

// Test 4: /game — click a game card (Ranked Duel)
await go("/game", "GAME for card");
await clickAndCheck("Ranked Duel card", 'a:has-text("Ranked Duel")');

// Test 5: /practice — Vocabulary
await go("/practice", "PRACTICE");
await clickAndCheck("Vocabulary", 'a:has-text("Vocabulary")');
// check back button on /words
await p.waitForTimeout(500);
console.log(`  on words URL: ${p.url()}`);
await clickAndCheck("Back from /words", 'button:has-text("Back")');

// Test 6: /practice — Mistake bank
await go("/practice", "PRACTICE for mistake");
await clickAndCheck("Mistake bank tile", 'a:has-text("Mistake bank")');
await p.waitForTimeout(500);
await clickAndCheck("Back from /mistakes", 'button:has-text("Back")');

console.log("\n--- console errors ---");
console.log(errs.length ? errs.slice(0,5).join("\n") : "(none)");

await b.close();
