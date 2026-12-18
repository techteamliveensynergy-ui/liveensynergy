"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** While a report is still being written (0132), re-read the page every few
 *  seconds so the write-up appears without the admin reloading. Stops after
 *  ~6 minutes; the "report ready" notification covers anyone who left. */
export function AutoRefresh({ everyMs = 5000, forMs = 360_000 }: { everyMs?: number; forMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => {
      if (Date.now() - started > forMs) return clearInterval(t);
      router.refresh();
    }, everyMs);
    return () => clearInterval(t);
  }, [router, everyMs, forMs]);
  return null;
}
