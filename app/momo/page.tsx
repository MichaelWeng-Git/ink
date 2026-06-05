"use client";

import { useState } from "react";
import MomoLive from "@/components/momo/MomoLive";
import MomoHistory from "@/components/momo/MomoHistory";
import MomoCustomize from "@/components/momo/MomoCustomize";

type Tab = "history" | "live" | "customize";

/**
 * /momo — Mò Mò tabbed surface per user mockup. Three tabs:
 *   - Live      → talk to Mò Mò right now (mascot + greeting + input)
 *   - History   → scroll through past messages, long ones collapsed
 *   - Customize → color, tone, future outfits
 *
 * "Live" is the default tab — opening this page reads as "talk now,"
 * the most common intent. Tab state is in-component (no URL persist)
 * because History/Customize aren't deep-linkable destinations.
 */
export default function MomoPage() {
  const [tab, setTab] = useState<Tab>("live");

  return (
    <div className="mx-auto w-full max-w-xl px-5 sm:px-6 pt-6 pb-24">
      {/* Tab pills */}
      <div
        className="flex gap-2 mb-8 p-1.5 rounded-full"
        role="tablist"
        style={{
          background: "var(--muted)",
          border: "1px solid var(--border)",
        }}
      >
        <TabPill label="History" active={tab === "history"} onClick={() => setTab("history")} />
        <TabPill label="Live" active={tab === "live"} onClick={() => setTab("live")} />
        <TabPill label="Customize" active={tab === "customize"} onClick={() => setTab("customize")} />
      </div>

      {tab === "live" && <MomoLive />}
      {tab === "history" && <MomoHistory />}
      {tab === "customize" && <MomoCustomize />}
    </div>
  );
}

function TabPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className="press flex-1 h-10 rounded-full text-sm font-extrabold tracking-tight transition-colors"
      style={{
        background: active ? "var(--foreground)" : "transparent",
        color: active ? "var(--background)" : "var(--muted-foreground)",
      }}
    >
      {label}
    </button>
  );
}
