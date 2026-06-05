import { ImageResponse } from "next/og";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * /launch — iOS PWA launch image (`apple-touch-startup-image`).
 *
 * Shown by iOS for the split second between tapping the Ink home-screen
 * icon and the WebView finishing parse + paint. Same brand identity as
 * the in-app SplashScreen so the handoff is seamless. Wired in
 * app/layout.tsx via <link rel="apple-touch-startup-image" href="/launch">.
 *
 * 1290×2796 = iPhone 14/15/16 Pro Max. iOS rescales for smaller phones.
 *
 * Font: embedded MaShanZheng so the rendered 墨 actually matches the
 * splash. Without this, Satori falls back to a system serif that looks
 * NOTHING like our brand.
 *
 * Colors: paper-night ink + honey halo on cream — matches apple-icon.
 */

export const runtime = "nodejs"; // ImageResponse needs node, not edge
export const dynamic = "force-static";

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
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#f5efde",
        }}
      >
        <div
          style={{
            fontFamily: "MaShanZheng",
            fontSize: 640,
            lineHeight: 0.85,
            color: "#2a2942",
            letterSpacing: "-0.02em",
            marginBottom: 80,
          }}
        >
          墨
        </div>
        <div
          style={{
            fontFamily: "system-ui, sans-serif",
            fontSize: 38,
            fontWeight: 800,
            letterSpacing: 12,
            textTransform: "uppercase",
            color: "#7a6f56",
          }}
        >
          Ink · 学中文
        </div>
      </div>
    ),
    {
      width: 1290,
      height: 2796,
      fonts: [
        { name: "MaShanZheng", data: maShanZheng, weight: 400, style: "normal" },
      ],
    },
  );
}
