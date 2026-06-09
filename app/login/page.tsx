import Link from "next/link";
import LoginCard from "@/components/LoginCard";
import MoMark from "@/components/MoMark";

export const metadata = {
  title: "Sign in · Ink",
};

export const dynamic = "force-dynamic";

/**
 * /login — minimal: 墨 mark + headline + card, vertically centered.
 *
 * Was top-aligned with pt-10. User redirected: "刚登录时的那个界面也
 * 要放在屏幕中间". Wrapped in min-h-dvh flex column center so the form
 * sits at optical screen center regardless of phone height.
 *
 * Brand 墨 was using `.font-hanzi` (which maps to Noto Serif SC — a
 * different style of Han glyph). User caught it: "刚登录界面的最上面
 * 有个'墨'的标志，那个字体为什么和我们 logo 的字体不一样". Switched
 * to `--font-hanzi-script` (Ma Shan Zheng — same calligraphic font as
 * the splash, the apple-icon, and the brand sheet).
 */
export default function LoginPage() {
  return (
    <div className="min-h-dvh flex items-center justify-center px-5 sm:px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="text-center mb-7">
          {/* SVG path — no font-loading race. Renders correctly on
              cold load, when the user is most likely to see this
              screen for the first time. */}
          <div className="mx-auto mb-3 inline-block">
            <MoMark size={72} color="#2a2942" />
          </div>
          {/* User: "first time and press sign up why does it still says
              welcome back". The hard-coded "Welcome back" greets every
              visitor including brand-new signups. Replaced with neutral
              "Welcome to Ink" which is true regardless of whether they
              have an account yet. The "Welcome back" beat with the
              user's email still happens INSIDE LoginCard when a returning
              user lands here with an active session. */}
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome to Ink
          </h1>
        </div>
        <LoginCard />
        {/* Duolingo / Google / Apple all put the legal links at the
            very bottom of the auth screen — small muted text, two
            links, single line. Same pattern here, so users have the
            T&C surface BEFORE they sign in. */}
        <p className="text-center text-[11px] text-muted-foreground mt-6 leading-relaxed">
          By continuing you agree to our{" "}
          <Link
            href="/terms"
            className="font-semibold underline underline-offset-2 hover:text-foreground"
          >
            Terms
          </Link>{" "}
          &amp;{" "}
          <Link
            href="/privacy"
            className="font-semibold underline underline-offset-2 hover:text-foreground"
          >
            Privacy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
