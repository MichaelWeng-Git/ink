import type { Metadata } from "next";
import BrainTeaserGame from "@/components/BrainTeaserGame";

export const metadata: Metadata = {
  title: "Brain Teaser · 脑筋急转弯 · Ink",
};

export default function BrainTeaserPage() {
  // Own chassis — not QuizGame. User asked for it to look DIFFERENT
  // from Memes and other quizzes, with a 3s "think" countdown and a
  // proper punchline reveal. See components/BrainTeaserGame.tsx.
  return <BrainTeaserGame />;
}
