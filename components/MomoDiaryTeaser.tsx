"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import InkBuddy from "@/components/InkBuddy";
import { getDeviceId } from "@/lib/device";
import { pickKaomoji } from "@/lib/kaomoji";

function localDay(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

type Status = "loading" | "waiting" | "ready";

/**
 * A small "letter from Mò Mò" teaser for /today. Pings the diary endpoint to
 * see whether today's entry exists yet, then shows one of two states:
 *   - "Mò Mò is writing today's page" (no entry yet)
 *   - "Mò Mò wrote: 「<first 18 chars>」" (entry exists — invite to read)
 *
 * No noise if the network is offline — silently absent.
 */
export default function MomoDiaryTeaser() {
  const [status, setStatus] = useState<Status>("loading");
  const [snippet, setSnippet] = useState<string | null>(null);

  useEffect(() => {
    const deviceId = getDeviceId();
    if (!deviceId) return;
    let cancelled = false;
    const day = localDay();
    fetch(`/api/momo/diary?deviceId=${encodeURIComponent(deviceId)}&day=${day}`)
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j?.entry?.hanzi) {
          setSnippet(j.entry.hanzi);
          setStatus("ready");
        } else {
          setStatus("waiting");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("waiting");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "loading") return null;

  const truncated =
    snippet && snippet.length > 24 ? `${snippet.slice(0, 22)}…` : snippet;

  return (
    <Link
      href="/momo/diary"
      className="card-float group relative block rounded-2xl overflow-hidden transition-shadow"
      style={{
        background: "var(--plum-soft)",
      }}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="shrink-0">
          <InkBuddy
            size={44}
            mood={status === "ready" ? "happy" : "thinking"}
            tint="var(--plum)"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-[0.22em] text-plum font-bold mb-0.5">
            墨墨的日记 · Letter from Mò Mò
          </div>
          {status === "ready" && truncated ? (
            <div className="font-hanzi text-sm sm:text-base leading-snug text-foreground/90 truncate">
              「{truncated}」
            </div>
          ) : (
            <div className="text-xs text-muted-foreground italic flex items-center gap-1.5">
              <span className="font-mono text-plum/80 not-italic select-none" aria-hidden>
                {pickKaomoji("thinking", localDay())}
              </span>
              Mò Mò is writing today&apos;s page.
            </div>
          )}
        </div>
        <span
          aria-hidden
          className="shrink-0 text-plum text-lg group-hover:translate-x-1 transition-transform"
        >
          →
        </span>
      </div>
    </Link>
  );
}
