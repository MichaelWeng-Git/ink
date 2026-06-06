"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The shared "big tap option" pattern used across Ink. Same shape as the
 * Onboarding flow's option buttons: 44×44 hanzi square on the left, label
 * + optional sub-label on the right, card-float shadow, breeze-soft when
 * selected.
 *
 * Used in: /practice quick drills, /profile tiles, /today's overflow rows.
 * Use this instead of inventing a new tile each time.
 */
type Tint = "neutral" | "breeze" | "jade" | "plum" | "apricot" | "cinnabar" | "sky" | "rose";

const TINTS: Record<Tint, { iconBg: string; iconFg: string; selectedBg: string; selectedRing: string }> = {
  neutral:  { iconBg: "var(--muted)",          iconFg: "var(--foreground)",     selectedBg: "var(--muted)",          selectedRing: "var(--foreground)" },
  breeze:   { iconBg: "var(--breeze-soft)",    iconFg: "var(--breeze-deep)",    selectedBg: "var(--breeze-soft)",    selectedRing: "var(--breeze)" },
  jade:     { iconBg: "var(--jade-soft)",      iconFg: "var(--jade-deep)",      selectedBg: "var(--jade-soft)",      selectedRing: "var(--jade)" },
  plum:     { iconBg: "var(--plum-soft)",      iconFg: "var(--plum-deep)",      selectedBg: "var(--plum-soft)",      selectedRing: "var(--plum)" },
  apricot:  { iconBg: "var(--apricot-soft)",   iconFg: "var(--apricot-deep)",   selectedBg: "var(--apricot-soft)",   selectedRing: "var(--apricot)" },
  cinnabar: { iconBg: "var(--cinnabar-soft)",  iconFg: "var(--cinnabar-deep)",  selectedBg: "var(--cinnabar-soft)",  selectedRing: "var(--cinnabar)" },
  sky:      { iconBg: "var(--sky-soft)",       iconFg: "var(--sky-deep)",       selectedBg: "var(--sky-soft)",       selectedRing: "var(--sky)" },
  rose:     { iconBg: "var(--rose-soft)",      iconFg: "var(--rose-deep)",      selectedBg: "var(--rose-soft)",      selectedRing: "var(--rose)" },
};

type CommonProps = {
  hanzi: string;
  label: string;
  sub?: string;
  tint?: Tint;
  selected?: boolean;
  className?: string;
  /** Optional custom glyph rendered inside the 44×44 chip in place of
   *  the hanzi character. Use for tiles where a bespoke SVG icon reads
   *  better than a single character (e.g. Vault → coin pile). */
  icon?: ReactNode;
};

type AsLink = CommonProps & { href: string; onClick?: never };
type AsButton = CommonProps & { href?: never; onClick: () => void };

export default function OptionTile(props: AsLink | AsButton) {
  const { hanzi, label, sub, tint = "neutral", selected = false, className = "", icon } = props;
  const t = TINTS[tint];

  const inner = (
    <>
      <span
        aria-hidden
        className="grid place-items-center shrink-0 rounded-xl font-hanzi"
        style={{
          width: 44,
          height: 44,
          fontSize: hanzi.length > 1 ? 16 : 22,
          fontWeight: 700,
          background: selected ? t.selectedRing : t.iconBg,
          color: selected ? "white" : t.iconFg,
        }}
      >
        {icon ?? hanzi}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-extrabold tracking-tight leading-tight">
          {label}
        </span>
        {sub && (
          <span className="block text-xs text-muted-foreground mt-0.5 leading-snug">
            {sub}
          </span>
        )}
      </span>
      <span
        aria-hidden
        className="shrink-0 text-muted-foreground/50 group-hover:translate-x-0.5 group-hover:text-foreground transition-all"
      >
        →
      </span>
    </>
  );

  const shared = `card-float group relative flex items-center gap-3.5 px-4 py-4 rounded-2xl text-left transition-shadow ${className}`;
  const style = {
    background: selected ? t.selectedBg : "var(--surface)",
    boxShadow: selected
      ? `0 1px 2px rgba(20,20,30,0.06), 0 6px 18px -6px ${t.selectedRing}, inset 0 0 0 2px ${t.selectedRing}`
      : undefined,
  };

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={shared} style={style}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={"onClick" in props ? props.onClick : undefined} className={shared} style={style}>
      {inner}
    </button>
  );
}
