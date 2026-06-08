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
  if (pathname.startsWith("/lesson/")) return true;
  if (
    pathname.startsWith("/duel/") &&
    pathname !== "/duel" &&
    pathname !== "/duel/"
  ) {
    return true;
  }
  if (pathname.startsWith("/room/")) return true;
  // /grade/<n>/<lesson-id> → at least 4 segments after split.
  if (
    pathname.startsWith("/grade/") &&
    pathname.split("/").filter(Boolean).length >= 3
  ) {
    return true;
  }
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
  return false;
}
