import LevelPickerPage from "@/components/onboarding/LevelPickerPage";

export const metadata = {
  title: "Pick your level · Ink",
  description: "Tell us where you're starting so we drop you into the right lessons.",
};

// /onboarding/level — the post-login "what level are you?" step.
// Lives as a real route (not a modal) so the user flow has a stable
// URL and the back button does the right thing if they bail. Step 2 of
// the explicit login → level → home pipeline.
export default function OnboardingLevelPage() {
  return <LevelPickerPage />;
}

// Force dynamic — this page reads/writes localStorage and can't be
// usefully pre-rendered at build time.
export const dynamic = "force-dynamic";
