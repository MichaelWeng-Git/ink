import SettingsRoot from "@/components/SettingsRoot";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Settings · Ink",
  description:
    "Manage your account, display, daily goal, and data. Export everything, delete account, sign out.",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 sm:px-6 pt-6 sm:pt-10 pb-12 fade-up">
      <div className="mb-5">
        <BackButton fallbackHref="/profile" label="Back" variant="pill" />
      </div>

      <header className="mb-6">
        <div className="text-[11px] uppercase tracking-[0.32em] text-muted-foreground font-bold mb-2">
          Settings
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
          Your settings.
        </h1>
      </header>

      <SettingsRoot />
    </div>
  );
}
