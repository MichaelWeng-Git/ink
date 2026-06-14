import type { MetadataRoute } from "next";

/**
 * PWA manifest — turns the site into an installable app.
 *
 * What this enables:
 *   - iOS: "Add to Home Screen" → fullscreen, no browser chrome,
 *          appears in the app switcher with its own card.
 *   - Android Chrome: same + a passive "Install" banner.
 *   - Desktop Chrome / Edge: small install icon in the URL bar.
 *
 * Note iOS Safari technically ignores most of this manifest (it reads
 * its own `apple-mobile-web-app-capable` meta + `apple-touch-icon`).
 * We populate both surfaces; see `app/layout.tsx` for the iOS meta tags
 * and `app/apple-icon.tsx` for the 180x180 home-screen icon.
 *
 * `start_url: /today` so launching from the home screen lands directly
 * on the lesson tree — not the marketing landing page, which is what
 * web visitors get.
 *
 * `display: "standalone"` is THE flag that gives the app-like feel:
 * no URL bar, no back/forward, just our chrome.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ink — Learn Chinese",
    short_name: "Ink",
    description: "Learn Chinese, the patient way.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    // Matches the current honey + paper-night palette (was old cinnabar
    // red). background_color = the splash bg iOS paints under our app
    // while it loads; theme_color = the status bar tint in PWA mode.
    // Using paper-night for the theme so the status bar reads cleanly
    // against the cream content area.
    background_color: "#f5efde",
    theme_color: "#2a2942",
    icons: [
      // Next.js App Router serves these PROGRAMMATIC icons at the URLs
      // shown — note NO `.png` extension. The mime type is set on the
      // response (image/png) so installers happily consume them.
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
      // 512×512 maskable — Android 12+ adaptive icon. Without a
      // maskable entry the launcher pads the square icon inside its
      // circle/squircle mask and it looks tiny and floating.
      {
        src: "/icon-maskable",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      // Also expose it as a plain 512 `any` so installers that want a
      // large source (Chrome desktop, Play-style install sheet) have one.
      {
        src: "/icon-maskable",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    categories: ["education", "books", "lifestyle"],
  };
}
