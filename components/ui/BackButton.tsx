"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Smart back navigation. If the user reached this page from within the app
 * (browser history exists), go back to whichever page they were on. If they
 * opened the URL directly (history is shallow), fall back to `fallbackHref`
 * — typically the URL hierarchy parent.
 *
 * Why not just `router.back()` everywhere? Because that sends users back to
 * whatever was open in the tab BEFORE the app loaded — e.g. Google search,
 * a tweet, an email — which is jarring. The fallback makes the worst case
 * "land on the canonical parent" instead of "leave the app entirely."
 */
export default function BackButton({
  fallbackHref,
  label = "Back",
  className,
  variant = "link",
}: {
  /** Where to send the user if there's no in-app history to go back to. */
  fallbackHref: string;
  /** Label text. Defaults to "Back". */
  label?: string;
  /** Extra Tailwind classes appended after the variant defaults. */
  className?: string;
  /** "link" = inline text style, "pill" = rounded button, "icon" = ✕ only. */
  variant?: "link" | "pill" | "icon";
}) {
  const router = useRouter();
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    // window.history.length > 2 means at least one prior in-tab navigation.
    // 1 = first page, 2 = came from one external page. >2 implies an
    // in-app step happened.
    setCanGoBack(typeof window !== "undefined" && window.history.length > 2);
  }, []);

  const onClick = () => {
    if (canGoBack) router.back();
    else router.push(fallbackHref);
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={label}
        className={`grid place-items-center w-10 h-10 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors text-xl ${className ?? ""}`}
      >
        ✕
      </button>
    );
  }

  if (variant === "pill") {
    // Bumped to h-12 + 16px text + 6px ledge per user "能不能把返回键
    // 搞大一点". Reads as the dominant top-of-page action.
    return (
      <button
        type="button"
        onClick={onClick}
        className={`press inline-flex items-center gap-2 h-12 px-6 rounded-full text-white text-base font-extrabold tracking-tight ${className ?? ""}`}
        style={{
          background: "var(--cinnabar)",
          boxShadow: "0 5px 0 var(--cinnabar-deep)",
        }}
      >
        ← {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 font-semibold inline-block ${className ?? ""}`}
    >
      ← {label}
    </button>
  );
}
