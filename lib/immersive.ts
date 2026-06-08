/**
 * "Immersive" route detection — shared between AppShell (deciding
 * what gets the data-game-page CSS lockdown) and LeaveGuardOverlay
 * (deciding when top-bar taps need a confirm-before-leave prompt).
 *
 * User: "在练习题或者游戏中如果用户点击了上面的 Profile 选项，你是
 * 需要一个'确认退出'按钮的". The same set of routes that used to
 * hide the top bar still needs the *navigation-out* guard — mid-
 * round taps on Ink / streak / avatar should ask "really leave?"
 * before whisking the player out of their game.
 */
export function isImmersiveRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;

  // ── Lessons + structured learning paths ─────────────────────────
  if (pathname.startsWith("/lesson/")) return true;
  // /grade/<n>/<lesson-id> → at least 4 segments after split.
  if (
    pathname.startsWith("/grade/") &&
    pathname.split("/").filter(Boolean).length >= 3
  ) {
    return true;
  }

  // ── 1v1 / multiplayer ──────────────────────────────────────────
  if (
    pathname.startsWith("/duel/") &&
    pathname !== "/duel" &&
    pathname !== "/duel/"
  ) {
    return true;
  }
  if (pathname.startsWith("/room/")) return true;

  // ── Games ──────────────────────────────────────────────────────
  if (
    pathname === "/game/chinese-memes" ||
    pathname === "/game/word-dragon" ||
    pathname === "/game/idiom-fill" ||
    pathname === "/game/tone-sleuth" ||
    pathname === "/game/brain-teaser"
  ) {
    return true;
  }
  if (pathname.startsWith("/ink-rumble")) return true;

  // ── Important practice flows ────────────────────────────────────
  // User: "是所有游戏或者在课程里都得这样或者重要的一些练习". These
  // are routes where the user is actively answering / scoring /
  // writing — not just reading. Skipping /read/<id> and /news
  // because those are passive consumption (a mis-tap losing your
  // place in an article is much milder than losing a quiz streak).
  if (pathname.startsWith("/practice/review")) return true;   // SRS queue
  if (pathname.startsWith("/practice/pinyin")) return true;   // Tone drill ear-training
  if (pathname.startsWith("/practice/session")) return true;  // Generic timed session
  if (pathname.startsWith("/challenge/play")) return true;    // Daily challenge in-game
  if (pathname.startsWith("/work")) return true;              // Tea-shop role-play
  if (pathname === "/write/practice") return true;            // Handwriting trace
  if (pathname === "/write/diary") return true;               // Mò Mò diary writing
  if (pathname.startsWith("/write/") && pathname.split("/").filter(Boolean).length >= 2) {
    return true;                                              // /write/<id> single-char trace
  }

  return false;
}
