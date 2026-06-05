import { ImageResponse } from "next/og";
import { readFileSync } from "fs";
import { join } from "path";

// 180x180 PNG for iOS "Add to Home Screen".
//
// FINAL identity per user direction "把墨蓝色 logo 当成整个 App 的
// 标识，背景做成米白色": one calligraphic 墨 in paper-night ink on a
// flat cream paper. No halo, no gradient, no shadow. The character
// (Ma Shan Zheng) does all the work.
//
// Used everywhere: app-icon (this file), favicon (icon.tsx), launch
// image (launch/route.tsx), splash screen, brand-sheet SVGs. One look,
// one brand, full stop.
//
// iOS caches this at install time — remove + re-add the PWA from
// Safari to pick up changes.

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const maShanZheng = readFileSync(
  join(process.cwd(), "public/fonts/MaShanZheng-Regular.ttf"),
);

export default async function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#f5efde",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: "MaShanZheng",
            fontSize: 150,
            color: "#2a2942",
            marginTop: -6,
          }}
        >
          墨
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "MaShanZheng", data: maShanZheng, weight: 400, style: "normal" },
      ],
    },
  );
}
