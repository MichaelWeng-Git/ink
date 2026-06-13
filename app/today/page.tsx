import LessonPath from "@/components/today/LessonPath";
import TodayHero from "@/components/today/TodayHero";
import DailyQuestCard from "@/components/today/DailyQuestCard";
import LensQuickCard from "@/components/today/LensQuickCard";
// NewsCard removed per user — Lens took its slot above the lesson path.

export const metadata = {
  title: "Learn · Ink",
  description: "Your lesson path — tap a node to start.",
};

/**
 * /today — the learn home. PlayHero (Create / Join multiplayer) sits
 * on top, then the lesson tree below.
 *
 * Was briefly stripped down to lesson-tree-only mid-session ("more like
 * Duolingo"), but the user asked the dark Create/Join card back —
 * they use it as the primary entry to multiplayer from the home screen,
 * not as a *replacement* for /today's job (which is forward progress
 * via the tree). Two things can coexist on this page.
 */
export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 sm:px-6 pt-4 sm:pt-6 pb-28 md:pb-12">
      <TodayHero />
      {/* The daily loop — lesson + game + Mò Mò, claim +15 金. The
          first actionable thing on the page: answers "今天该干嘛"
          before the user scrolls anywhere. */}
      <DailyQuestCard />
      <LensQuickCard />
      <LessonPath />
    </div>
  );
}
