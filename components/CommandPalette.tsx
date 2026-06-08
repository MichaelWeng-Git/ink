"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { isImmersiveRoute } from "@/lib/immersive";
import { requestNavigation } from "@/lib/leave-guard";
import { Command } from "cmdk";
import { Search } from "lucide-react";
import { grades } from "@/lib/curriculum";
import { scenarios } from "@/lib/scenarios";
import { decks } from "@/lib/hsk-decks";
import { readers } from "@/lib/readers";
import { allWords } from "@/lib/all-words";

type Action = {
  id: string;
  label: string;
  hint?: string;
  hanzi?: string;
  group: string;
  perform: (router: ReturnType<typeof useRouter>) => void;
  keywords?: string;
  /** Destination href if this action just navigates. Lets the
   *  invocation site route through the immersive-flow LeaveGuard
   *  (confirm-before-leave) when applicable. Actions that DO
   *  something other than nav can omit this. */
  navHref?: string;
};

function buildActions(): Action[] {
  const actions: Action[] = [];

  // Pre-launch hygiene pass (task #51 — Hide half-baked features):
  // every entry here has been hand-verified to (a) work end-to-end,
  // (b) have real content, (c) not duplicate a redirect. The
  // following were REMOVED — keep them out unless you actually
  // promote the underlying feature:
  //
  //   • /scenarios, /stories, /decks   — next.config redirects;
  //     showing them in Cmd+K shipped two entries to the same place.
  //   • /momo/diary                    — UI still rough, no
  //     persistence; user reads "broken".
  //   • /write, /write/diary           — handwriting judge isn't
  //     polished. Keep until the camera-OCR loop is solid.
  //   • /profile/words                 — Hanzi-dex tile was deleted
  //     from /profile per user ("没什么用"); surfacing it in search
  //     was a dead-end.
  //   • /profile/leaderboard           — handwriting leaderboard
  //     has no submitted content yet; empty page reads as broken.
  //
  // ADDED — surfaces the modern game tiles + Lens that the previous
  // list missed (Brain Teaser, Chinese Memes, Ink Rumble, Vault).
  const pages: { href: string; label: string; hanzi: string }[] = [
    { href: "/today", label: "Today", hanzi: "今" },
    { href: "/practice", label: "Practice", hanzi: "练" },
    { href: "/game", label: "Game", hanzi: "戏" },
    { href: "/momo", label: "Mò Mò chat", hanzi: "墨" },
    { href: "/duel", label: "Ranked duel", hanzi: "赛" },
    { href: "/challenge", label: "Daily challenge", hanzi: "挑" },
    { href: "/practice/review", label: "Review queue", hanzi: "忆" },
    { href: "/practice/pinyin", label: "Pinyin training", hanzi: "音" },
    { href: "/game/word-dragon", label: "Word Dragon", hanzi: "龙" },
    { href: "/game/tone-sleuth", label: "Tone Sleuth", hanzi: "侦" },
    { href: "/game/idiom-fill", label: "Idiom fill", hanzi: "语" },
    { href: "/game/brain-teaser", label: "Brain Teaser", hanzi: "脑" },
    { href: "/game/chinese-memes", label: "Chinese Memes", hanzi: "梗" },
    { href: "/ink-rumble", label: "Ink Rumble", hanzi: "斗" },
    { href: "/lens", label: "Lens · camera translate", hanzi: "镜" },
    { href: "/work", label: "Tea-shop scenario", hanzi: "铺" },
    { href: "/read", label: "Reading", hanzi: "读" },
    { href: "/news", label: "News", hanzi: "闻" },
    { href: "/profile", label: "Profile", hanzi: "我" },
    { href: "/profile/medals", label: "Medals & tier", hanzi: "章" },
    { href: "/profile/vault", label: "Vault · coins & outfits", hanzi: "金" },
    { href: "/mistakes", label: "Mistake bank", hanzi: "错" },
    { href: "/settings", label: "Settings", hanzi: "设" },
    { href: "/about", label: "About Ink", hanzi: "关" },
    { href: "/privacy", label: "Privacy", hanzi: "私" },
    { href: "/terms", label: "Terms", hanzi: "条" },
  ];
  for (const p of pages) {
    actions.push({
      id: `page:${p.href}`,
      label: p.label,
      hanzi: p.hanzi,
      group: "Go to",
      perform: (r) => r.push(p.href),
      navHref: p.href,
      keywords: p.label.toLowerCase(),
    });
  }

  // Grades
  for (const g of grades) {
    actions.push({
      id: `grade:${g.number}`,
      label: `Grade ${g.number} · ${g.title}`,
      hanzi: g.hanziNumeral,
      group: "Grades",
      perform: (r) => r.push(`/grade/${g.number}`),
      navHref: `/grade/${g.number}`,
      keywords: `${g.title} grade ${g.number} ${g.tagline}`.toLowerCase(),
    });
    for (const l of g.lessons) {
      actions.push({
        id: `lesson:${g.number}:${l.id}`,
        label: l.title,
        hint: `Grade ${g.number} · ${l.subtitle}`,
        hanzi: l.words[0]?.hanzi[0],
        group: "Lessons",
        perform: (r) => r.push(`/grade/${g.number}/${l.id}`),
        navHref: `/grade/${g.number}/${l.id}`,
        keywords: `${l.title} ${l.subtitle}`.toLowerCase(),
      });
    }
  }

  // Scenarios
  for (const s of scenarios) {
    actions.push({
      id: `scenario:${s.id}`,
      label: s.title,
      hint: s.setting,
      hanzi: s.chineseTitle[0],
      group: "Scenarios",
      perform: (r) => r.push(`/scenarios/${s.id}`),
      keywords: `${s.title} ${s.chineseTitle} scenario`.toLowerCase(),
    });
  }

  // Decks
  for (const d of decks) {
    actions.push({
      id: `deck:${d.id}`,
      label: d.title,
      hint: d.blurb,
      hanzi: String(d.hsk),
      group: "Decks",
      perform: (r) => r.push(`/decks/${d.id}`),
      keywords: `${d.title} hsk deck`.toLowerCase(),
    });
  }

  // Readers
  for (const r of readers) {
    actions.push({
      id: `reader:${r.id}`,
      label: r.title,
      hint: r.blurb,
      hanzi: r.chineseTitle[0],
      group: "Reading",
      perform: (rt) => rt.push(`/read/${r.id}`),
      keywords: `${r.title} ${r.chineseTitle} reading`.toLowerCase(),
    });
  }

  // Words — searchable by hanzi, pinyin, english. Selecting a word opens
  // the Hanzi-dex (your personal dictionary view) so users can see context.
  for (const [hanzi, w] of allWords()) {
    actions.push({
      id: `word:${hanzi}`,
      label: hanzi,
      hint: `${w.pinyin} · ${w.english}`,
      group: "Words",
      perform: (r) => r.push(`/profile/words?hanzi=${encodeURIComponent(hanzi)}`),
      keywords: `${hanzi} ${w.pinyin} ${w.english}`.toLowerCase(),
    });
  }

  return actions;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const actions = useMemo(() => buildActions(), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    function onToggle() {
      setOpen((o) => !o);
    }
    document.addEventListener("keydown", onKey);
    window.addEventListener("ink:command-palette", onToggle);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("ink:command-palette", onToggle);
    };
  }, [open]);

  // When the palette opens, fire a global "dismiss everything else" so any
  // floating popovers (HanziPopover, etc.) close themselves — otherwise
  // they stack behind the palette and feel like duplicate dialogs.
  useEffect(() => {
    if (open && typeof window !== "undefined") {
      window.dispatchEvent(new Event("ink:dismiss-popovers"));
    }
  }, [open]);

  // Group actions by group label, preserving order
  const groups = useMemo(() => {
    const map = new Map<string, Action[]>();
    for (const a of actions) {
      const arr = map.get(a.group) ?? [];
      arr.push(a);
      map.set(a.group, arr);
    }
    return Array.from(map.entries());
  }, [actions]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] grid items-start justify-center pt-[12vh] px-4 fade-in">
      <div
        className="absolute inset-0 bg-foreground/60 backdrop-blur-md"
        onClick={() => setOpen(false)}
      />
      <Command
        label="Command Palette"
        className="relative w-full max-w-xl rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden pop"
        loop
      >
        <div className="flex items-center gap-3 border-b border-border px-4 h-12">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
          <Command.Input
            placeholder="Search lessons, words, scenarios…"
            className="flex-1 h-full bg-transparent border-none outline-none text-[15px] placeholder:text-muted-foreground"
          />
          <kbd className="hidden sm:inline-block text-[10px] font-mono text-muted-foreground border border-border rounded px-1.5 py-0.5">
            Esc
          </kbd>
        </div>

        <Command.List className="max-h-[60vh] overflow-y-auto p-2">
          <Command.Empty className="py-12 text-center text-sm text-muted-foreground">
            <div className="font-hanzi text-3xl mb-2 text-muted-foreground/40">无</div>
            Nothing found.
          </Command.Empty>

          {groups.map(([group, items]) => (
            <Command.Group
              key={group}
              heading={group}
              className="pb-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.18em] [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              {items.map((a) => (
                <Command.Item
                  key={a.id}
                  value={`${a.label} ${a.keywords ?? ""}`}
                  onSelect={() => {
                    setOpen(false);
                    // If this action just navigates AND we're inside
                    // an immersive flow, route through the leave-
                    // guard so the user sees a confirm before being
                    // whisked away. Non-nav actions or non-immersive
                    // routes go through the original perform path.
                    if (a.navHref && isImmersiveRoute(pathname)) {
                      requestNavigation(a.navHref);
                    } else {
                      a.perform(router);
                    }
                  }}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer text-sm aria-selected:bg-muted aria-selected:text-foreground transition-colors"
                >
                  {a.hanzi && (
                    <span className="grid place-items-center w-7 h-7 rounded-xl bg-muted shrink-0 font-hanzi text-sm font-semibold text-foreground/70">
                      {a.hanzi}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium truncate">{a.label}</span>
                    {a.hint && (
                      <span className="block text-xs text-muted-foreground truncate">
                        {a.hint}
                      </span>
                    )}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          ))}
        </Command.List>

        <div className="border-t border-border px-4 py-2 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>↑ ↓ to navigate · ↵ to select</span>
          <span>
            <kbd className="font-mono">⌘K</kbd> to toggle
          </span>
        </div>
      </Command>
    </div>
  );
}
