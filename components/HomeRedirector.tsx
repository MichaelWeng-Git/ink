"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isOnboarded } from "@/lib/onboarding";

// On the marketing /, push onboarded users straight into /today.
// First-timers see the marketing page (and the Onboarding modal mounted globally).
export default function HomeRedirector() {
  const router = useRouter();
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isOnboarded()) router.replace("/today");
  }, [router]);
  return null;
}
