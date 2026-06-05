"use client";

import { Search } from "lucide-react";

/**
 * The visible "open the command palette" button. Two display variants
 * controlled by `variant`:
 *
 *   - "pill"  (desktop): a search-input-looking chip with the ⌘K hint
 *   - "icon"  (mobile):  a plain 40×40 round search icon, tap-target sized
 *
 * Both dispatch the same `ink:command-palette` event that CommandPalette
 * listens for. Same keyboard shortcut (Cmd/Ctrl+K) still works regardless.
 */
export default function CommandTrigger({
  variant = "pill",
}: {
  variant?: "pill" | "icon";
}) {
  const open = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("ink:command-palette"));
    }
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={open}
        className="grid place-items-center w-10 h-10 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
        aria-label="Search"
        title="Search"
      >
        <Search className="w-[18px] h-[18px]" aria-hidden />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      className="inline-flex items-center gap-2 h-9 pl-3 pr-2 rounded-full bg-muted/70 hover:bg-muted text-xs text-muted-foreground transition-colors"
      aria-label="Open command palette"
      title="Search (⌘K)"
    >
      <Search className="w-3.5 h-3.5" aria-hidden />
      <span className="hidden sm:inline">Search anything…</span>
      <kbd className="font-mono text-[10px] bg-background border border-border rounded px-1.5 py-0.5">
        ⌘K
      </kbd>
    </button>
  );
}
