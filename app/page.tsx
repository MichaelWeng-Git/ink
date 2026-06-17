import RootRedirect from "@/components/RootRedirect";

export const metadata = {
  title: "Ink — Learn Chinese",
  description: "Learn Chinese, the patient way.",
};

// Force dynamic — the redirect target depends on per-device state
// (localStorage), so there's nothing useful to pre-render.
export const dynamic = "force-dynamic";

/**
 * Root `/` — no marketing landing page. User wanted parity with the
 * installed PWA, which opens straight on login: "我们网站就不要 landing
 * page，直接进到我们网站直接来个 log in page".
 *
 * RootRedirect decides client-side: a returning/onboarded user goes to
 * /today, everyone else to /login. The old marketing page still lives
 * at /welcome for anyone who wants the pitch.
 */
export default function RootPage() {
  return <RootRedirect />;
}
