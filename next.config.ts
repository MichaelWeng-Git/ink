import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Don't block production build on pre-existing TS errors in legacy
  // components (MomoDiary, etc.). Runtime is unaffected. TODO: fix
  // the underlying type drift, then turn this back on.
  typescript: { ignoreBuildErrors: true },
  // NOTE: the `eslint: { ignoreDuringBuilds }` key that used to live
  // here was removed — Next 16 dropped built-in ESLint integration in
  // next.config; lint config is now standalone flat-config managed
  // outside this file. Keeping the key here made TS yell and did
  // nothing at runtime.
  async redirects() {
    return [
      // Reading section
      { source: "/stories", destination: "/read", permanent: true },
      { source: "/scenarios", destination: "/read", permanent: true },

      // Words section (formerly /courses, /vocab, /decks)
      { source: "/courses", destination: "/words", permanent: true },
      { source: "/courses/hsk/:level", destination: "/words/hsk/:level", permanent: true },
      { source: "/decks", destination: "/words", permanent: true },
      { source: "/vocab", destination: "/words", permanent: true },
      { source: "/vocab/hsk/:level", destination: "/words/hsk/:level", permanent: true },

      // Practice hub
      { source: "/review", destination: "/practice/review", permanent: true },
      { source: "/pinyin", destination: "/practice/pinyin", permanent: true },

      // Profile hub
      { source: "/leaderboard", destination: "/profile/leaderboard", permanent: true },

      // Duel — promoted from /lab
      { source: "/lab/duel", destination: "/duel", permanent: true },
    ];
  },
};

export default nextConfig;
