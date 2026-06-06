"use client";

import OptionTile from "@/components/ui/OptionTile";
import { useLensCount } from "@/lib/lens-history";
import { CameraIcon } from "@/components/ProfileTileIcons";

/**
 * Dynamic Lens history tile — shows the user's running count of
 * camera-identified words so /profile feels alive instead of all-
 * static. Same visual shape as a regular OptionTile so it fits the
 * grid, plus the bespoke <CameraIcon /> so it matches the rest of
 * the profile glyph set.
 */
export default function LensCountTile() {
  const n = useLensCount();
  const sub =
    n === 0
      ? "Snap something to start."
      : `${n} ${n === 1 ? "word" : "words"} captured.`;
  return (
    <OptionTile
      href="/profile/lens"
      hanzi="镜"
      label="Lens history"
      sub={sub}
      tint="plum"
      icon={<CameraIcon />}
    />
  );
}
