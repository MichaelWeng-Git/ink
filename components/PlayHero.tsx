"use client";

import { useState } from "react";
import CreateRoomModal from "@/components/CreateRoomModal";
import JoinRoomModal from "@/components/JoinRoomModal";
import { hapticTap } from "@/lib/haptic";

/**
 * The dark "Play" hero — big "Play" title on the left, Create / Join
 * buttons stacked on the right. Hosting/joining a friend's game. Shared
 * by /today and /game (the user sketched it on both).
 */
export default function PlayHero({ className = "" }: { className?: string }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <>
      <section
        className={`relative rounded-3xl overflow-hidden text-white ${className}`}
        style={{
          background: `
            radial-gradient(at 88% 110%, color-mix(in oklab, var(--cinnabar) 50%, transparent) 0%, transparent 60%),
            radial-gradient(at 0% 0%, color-mix(in oklab, var(--plum) 45%, transparent) 0%, transparent 55%),
            linear-gradient(135deg, #161826 0%, #060810 100%)
          `,
          // Soft drop shadow only — the hard `0 6px 0` ledge looked
          // like a rectangular slab under the rounded card on phones.
          boxShadow: "0 18px 36px -12px rgba(13,17,36,0.5), 0 4px 10px -4px rgba(13,17,36,0.25)",
        }}
      >
        <span
          aria-hidden
          className="absolute select-none pointer-events-none"
          style={{
            fontFamily: "var(--font-hanzi-script), 'Ma Shan Zheng', serif",
            fontWeight: 400,
            fontSize: "clamp(150px, 38vw, 240px)",
            lineHeight: 0.7,
            color: "rgba(255,255,255,0.06)",
            right: "-4%",
            top: "-18%",
            letterSpacing: "-0.06em",
            transform: "rotate(-5deg)",
          }}
        >
          玩
        </span>

        <div className="relative p-5 sm:p-6 flex items-center gap-4">
          <div className="min-w-0 flex-1">
            {/* Title only — eyebrow ("玩") and subtitle ("Host a
                room…") both stripped per user "尽量把所有的简介都去掉".
                The big calligraphy 玩 in the background is identity
                enough. */}
            <h1
              className="font-extrabold tracking-tight leading-none"
              style={{ fontSize: "clamp(34px, 8vw, 52px)", letterSpacing: "-0.03em" }}
            >
              Play
            </h1>
          </div>

          <div className="flex flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => { hapticTap(); setCreateOpen(true); }}
              // Primary Create — bright white tile with hard bottom ledge.
              // Anchors the dark hero with a high-contrast "tap me first"
              // affordance; the Duolingo 3D press sells the tactile feel.
              className="btn-duo btn-duo-sm w-auto px-5"
              style={{
                background: "#fff",
                color: "#0d1124",
                ["--btn-shadow" as never]: "rgba(0,0,0,0.45)",
              }}
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => { hapticTap(); setJoinOpen(true); }}
              // Secondary Join — outline ghost in the dark hero, with a
              // muted-white ledge so the press still has weight.
              className="btn-duo btn-duo-sm w-auto px-5"
              style={{
                background: "transparent",
                color: "rgba(255,255,255,0.92)",
                border: "1.5px solid rgba(255,255,255,0.28)",
                ["--btn-shadow" as never]: "rgba(255,255,255,0.18)",
              }}
            >
              Join
            </button>
          </div>
        </div>
      </section>

      <CreateRoomModal open={createOpen} onClose={() => setCreateOpen(false)} />
      {joinOpen && <JoinRoomModal onClose={() => setJoinOpen(false)} />}
    </>
  );
}
