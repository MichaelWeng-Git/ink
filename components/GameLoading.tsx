/**
 * Shared loading screen for /game/<slug> routes. Replaces the white-
 * flash that Next renders for ~0.4–1.2s while it loads + parses the
 * page's JS chunk. User feedback: "我现在进每个游戏都要加载很久".
 *
 * Renders a centred ink stamp (墨) with a subtle ripple — feels like a
 * deliberate splash, not a missing-content state. Server component:
 * 0 client JS, paints on the first response.
 */
export default function GameLoading({ label }: { label?: string }) {
  return (
    <div
      className="fixed inset-0 grid place-items-center"
      style={{ background: "var(--background)" }}
      aria-busy
      aria-label={label ?? "Loading game"}
    >
      <div className="text-center">
        <div
          className="font-hanzi mx-auto grid place-items-center"
          style={{
            width: 88,
            height: 88,
            fontSize: 56,
            fontWeight: 500,
            color: "white",
            background: "var(--cinnabar, #c8362d)",
            borderRadius: 14,
            fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
            boxShadow: "0 12px 32px -10px rgba(200,54,45,0.5), inset 0 0 0 1px rgba(255,255,255,0.18)",
            animation: "gameLoadStamp 1.4s ease-in-out infinite",
            transform: "rotate(-2deg)",
          }}
        >
          墨
        </div>
        {label && (
          <div
            className="mt-4 text-[11px] uppercase tracking-[0.32em] font-extrabold"
            style={{ color: "var(--muted-foreground, rgba(0,0,0,0.5))" }}
          >
            {label}
          </div>
        )}
      </div>
      <style>{`
        @keyframes gameLoadStamp {
          0%, 100% { transform: rotate(-2deg) scale(1);   opacity: 0.95; }
          50%      { transform: rotate(-2deg) scale(1.04); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
