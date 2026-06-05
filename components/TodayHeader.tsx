"use client";

import { useEffect, useState } from "react";
import { getOnboarding } from "@/lib/onboarding";

function greeting(name: string): string {
  const h = new Date().getHours();
  const time =
    h < 5 ? "Late night" : h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
  return name ? `${time}, ${name}.` : `${time}.`;
}

function dateLine(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export default function TodayHeader() {
  const [name, setName] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const o = getOnboarding();
    if (o?.displayName) setName(o.displayName);
  }, []);

  if (!mounted) {
    return (
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-extrabold text-2xl sm:text-3xl tracking-tight leading-tight">
          Today
        </h1>
        <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-semibold shrink-0">
          {dateLine()}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-baseline justify-between gap-3">
      <h1 className="font-extrabold text-2xl sm:text-3xl tracking-tight leading-tight truncate">
        {greeting(name)}
      </h1>
      <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground font-semibold shrink-0">
        {dateLine()}
      </div>
    </div>
  );
}
