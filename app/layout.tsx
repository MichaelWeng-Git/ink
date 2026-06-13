import type { Metadata } from "next";
import {
  Inter,
  Noto_Serif_SC,
  Noto_Sans_SC,
} from "next/font/google";
// Ma Shan Zheng is no longer loaded via next/font/google — it was
// configured with subsets:["latin"] which doesn't include Han glyphs,
// so 墨 was always rendered in a fallback font. Now served locally via
// @font-face in globals.css (display:block + preload).
import "./globals.css";
import Onboarding from "@/components/Onboarding";
import SideNav from "@/components/SideNav";
import BottomTabBar from "@/components/BottomTabBar";
import CommandPalette from "@/components/CommandPalette";
import MomoFloatingButton from "@/components/MomoFloatingButton";
import CelebrationOverlay from "@/components/CelebrationOverlay";
import CoinEarnToast from "@/components/CoinEarnToast";
import StreakFreezeToast from "@/components/StreakFreezeToast";
import StreakHeartbeatMount from "@/components/StreakHeartbeatMount";
import MobilePromptGuards from "@/components/MobilePromptGuards";
import LeaveGuardOverlay from "@/components/LeaveGuardOverlay";
import TopRightControls from "@/components/TopRightControls";
import AppShell from "@/components/AppShell";
import SyncBoot from "@/components/SyncBoot";
import SplashScreen from "@/components/SplashScreen";
import RequireAuthGate from "@/components/RequireAuthGate";
import SwRegister from "@/components/SwRegister";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const notoSerifSC = Noto_Serif_SC({
  variable: "--font-hanzi-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const notoSansSC = Noto_Sans_SC({
  variable: "--font-hanzi-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

// Ma Shan Zheng — DISABLED. next/font/google with subsets:["latin"]
// downloads only ASCII glyphs, so 墨 (Han glyph) was always falling
// back to the system font. We now serve the actual MaShanZheng-Regular
// .ttf from /public/fonts via @font-face (declared in globals.css) with
// font-display:block — kills the FOUT the user caught ("先用正常字体
// 的米色遮罩，然后再切换"). Keeping the variable wired so any code that
// references --font-hanzi-script keeps working; the global @font-face
// owns the actual delivery.
const maShanZheng = { variable: "--font-hanzi-script" } as const;

export const metadata: Metadata = {
  title: "Ink — Learn Chinese, the patient way.",
  description:
    "Nine grades. One quiet card at a time. The classical curriculum, redesigned.",
  // PWA / iOS standalone-app behaviour. When a user "Adds to Home Screen"
  // from Safari, these tell iOS to launch fullscreen (no URL bar / no
  // tab UI), use a dark status-bar style so our brand background shows,
  // and treat the saved icon as our cinnabar 墨 from app/apple-icon.tsx.
  appleWebApp: {
    capable: true,
    title: "Ink",
    statusBarStyle: "black-translucent",
  },
  applicationName: "Ink",
  manifest: "/manifest.webmanifest",
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

// Theme color drives both the iOS status-bar tint (when not using the
// translucent style above) and the Android tab/header tint when our
// site is open. Two colors: light = paper, dark = ink — auto-picks per
// user's system theme.
export const viewport = {
  // Matches the current palette (cream + paper-night). Was on the old
  // cinnabar-era colors; user redirected the brand to "墨蓝 + 米白" so
  // the status-bar tint must follow.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5efde" },
    { media: "(prefers-color-scheme: dark)",  color: "#2a2942" },
  ],
  // viewportFit: 'cover' lets us paint edge-to-edge on phones with
  // notches / dynamic islands; combined with env(safe-area-inset-*) in
  // components/AppShell + BottomTabBar, content avoids the cutouts.
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  // Prevents the Safari URL bar jiggle when the user pinches to zoom
  // inside lesson cards; we still allow accessibility zoom via the OS.
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSerifSC.variable} ${notoSansSC.variable} ${maShanZheng.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Preload the brand calligraphic font so the 墨 character on
            login / splash / loading overlays paints in Ma Shan Zheng
            from the very first frame. Without this, font-display:block
            shows nothing until the font finishes downloading. */}
        <link
          rel="preload"
          href="/fonts/MaShanZheng-Regular.ttf"
          as="font"
          type="font/ttf"
          crossOrigin="anonymous"
        />
        {/* iOS PWA launch image — shown by iOS between icon-tap and our
            HTML painting. Without this, iOS shows a black (or blank)
            placeholder which the user perceived as "前面黑屏". One
            image at the biggest common iPhone size; iOS scales for
            smaller screens. Generated at /apple-icon-startup. */}
        <link
          rel="apple-touch-startup-image"
          href="/launch"
        />
      </head>
      <body className="min-h-full bg-background text-foreground">
        {/* React-based splash. CONFIRMED safe: this component manages
            its own DOM via React state, so there's no hydration
            mismatch with raw HTML mutation (that's what crashed Safari
            nav last time — we DOM-removed an element React still
            thought existed). Component uses inline styles + position
            fixed, renders into the SSR HTML via useState(()=>true),
            then fades + unmounts itself after 800ms client-side. */}
        <SplashScreen />

        {/* Desktop left rail — auto-hides on marketing routes */}
        <SideNav />

        {/* Desktop top-right: settings gear + auth — auto-hides on marketing */}
        <TopRightControls />

        {/* Owns the cloud-sync lifecycle for every page (mobile + desktop).
            Used to live inside AuthMenu, which is desktop-only — meaning
            mobile users' progress never synced. Headless, renders nothing. */}
        <SyncBoot />

        {/* Force new visitors (no session AND no local onboarding flag)
            into /login first. Existing offline/guest users still pass
            through unchanged. Headless. */}
        <RequireAuthGate />

        {/* SwRegister temporarily disabled during nav-failure
            binary search. Was attempting to unregister any lingering
            SW from earlier botched experiment. */}
        {/* <SwRegister /> */}

        <Onboarding />
        <CommandPalette />
        <CelebrationOverlay />
        {/* Global "+N 金" toast — fires on any wallet.creditCoins()
            call. Coalesces rapid bursts. Headless until coins arrive. */}
        <CoinEarnToast />
        {/* Pops when a streak freeze card actually saves the streak.
            User audit #7: "Streak 冻结卡用了就弹通知". */}
        <StreakFreezeToast />
        {/* Foreground streak nudge — fires a Notification API ping
            after 7pm if the user has a live streak and hasn't
            practiced yet. iOS PWAs honour Notifications only after
            install, so this is wrapped in feature detection.
            User audit #10: "Streak 通知（Web Push）". */}
        <StreakHeartbeatMount />
        {/* Landscape curtain + iPhone Safari "add to home" hint.
            Both headless until conditions trigger. */}
        <MobilePromptGuards />
        {/* Confirm-before-leave sheet — intercepts top-bar taps
            while inside immersive flows (lesson / game / room /
            duel / Ink Rumble). Headless until the leave-guard
            event fires. */}
        <LeaveGuardOverlay />

        {/* AppShell renders the mobile header + the main wrapper. Marketing
            pages (/, /login, /privacy, /terms) get a clean shell with no
            chrome offsets so the page can lay out edge-to-edge. */}
        <AppShell>{children}</AppShell>

        <MomoFloatingButton />
        <BottomTabBar />
      </body>
    </html>
  );
}
