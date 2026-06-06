import LensCamera from "@/components/LensCamera";
import BackButton from "@/components/ui/BackButton";

export const metadata = {
  title: "Lens · Ink",
  description: "Point your camera at anything to learn its Chinese name.",
};

/**
 * /lens — stripped to the bone per user "点进 Lens 之后直接就能拍照，
 * 而不是点进去后再跳转到另一个页面". No intro title, no description
 * paragraph — just a small Back button and the LensCamera. LensCamera
 * itself auto-triggers the OS camera on first mount.
 */
export default function LensPage() {
  return (
    <div className="mx-auto max-w-xl px-5 sm:px-6 py-4 pb-24">
      <div className="mb-2">
        <BackButton fallbackHref="/today" label="Back" variant="pill" />
      </div>
      {/* autoOpen restored: per user, tapping into Lens should fire the
          camera immediately. The mode switcher now lives as a floating
          chip on the preview screen (Google-Translate style), not on
          the landing. */}
      <LensCamera autoOpen />
    </div>
  );
}
