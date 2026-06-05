import { ImageResponse } from "next/og";
import { readFileSync } from "fs";
import { join } from "path";

// 32x32 favicon. At this size halos / strokes disappear into anti-alias
// mush, so this is just the calligraphic 墨 on flat cream — same brand
// language as apple-icon, scaled down honest.
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

const maShanZheng = readFileSync(
  join(process.cwd(), "public/fonts/MaShanZheng-Regular.ttf"),
);

export default async function Icon() {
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
            fontSize: 28,
            color: "#2a2942",
            marginTop: -2,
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
