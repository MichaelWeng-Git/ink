import { ImageResponse } from "next/og";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * /icon-maskable — 512×512 PNG with the brand 墨 sized inside the
 * Android "maskable" safe zone (inner ~80% radius).
 *
 * Why: the manifest's existing icons are `purpose: "any"`. On Android
 * 12+ the launcher MASKS the app icon to a circle / squircle / teardrop
 * depending on the device theme. With an `any`-only icon, Android pads
 * the whole square inside the mask and the result looks tiny and
 * floating. A dedicated maskable icon — solid cream bleeding to the
 * edges, character pulled toward the center — fills the mask edge to
 * edge and reads as a proper adaptive icon.
 *
 * The 墨 is ~52% of the canvas so it stays well within the safe zone
 * even on aggressive circular masks.
 */

export const runtime = "nodejs";
export const dynamic = "force-static";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

const maShanZheng = readFileSync(
  join(process.cwd(), "public/fonts/MaShanZheng-Regular.ttf"),
);

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          // Cream bleeds to all four edges so the launcher mask never
          // clips into empty space.
          background: "#f5efde",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: "MaShanZheng",
            fontSize: 268,
            color: "#2a2942",
            marginTop: -12,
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
