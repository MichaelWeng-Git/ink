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
      {/* No autoOpen: with the new 3-mode switcher (Word / 中→EN / EN→中),
          users need to pick a direction BEFORE the OS camera fires.
          The landing now shows the switcher + a big shutter button —
          one tap to choose, one tap to shoot. */}
      <LensCamera />
    </div>
  );
}
