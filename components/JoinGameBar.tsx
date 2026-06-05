"use client";

import { useState } from "react";
import CreateRoomModal from "@/components/CreateRoomModal";
import JoinRoomModal from "@/components/JoinRoomModal";
import { hapticTap } from "@/lib/haptic";

/**
 * "Play with friends" entry at the top of /game — two equal buttons,
 * Create room / Join with code. Both open portal modals (shared with
 * the /today Play hero).
 */
export default function JoinGameBar() {
  const [hostOpen, setHostOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 mb-6">
        <button
          type="button"
          onClick={() => { hapticTap(); setHostOpen(true); }}
          className="press h-14 rounded-2xl text-white text-sm font-extrabold tracking-tight inline-flex items-center justify-center gap-2"
          style={{ background: "var(--cinnabar)", boxShadow: "0 5px 9px -3px var(--cinnabar-deep)" }}
        >
          <span className="font-hanzi text-base leading-none">开</span>
          Create room
        </button>
        <button
          type="button"
          onClick={() => { hapticTap(); setJoinOpen(true); }}
          className="press h-14 rounded-2xl text-foreground text-sm font-extrabold tracking-tight inline-flex items-center justify-center gap-2 bg-surface"
          style={{ border: "2px solid var(--border)", boxShadow: "0 5px 9px -3px var(--border)" }}
        >
          <span className="font-hanzi text-base leading-none">入</span>
          Join with code
        </button>
      </div>

      <CreateRoomModal open={hostOpen} onClose={() => setHostOpen(false)} />
      {joinOpen && <JoinRoomModal onClose={() => setJoinOpen(false)} />}
    </>
  );
}
