"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Lands a `#fragment` link on its target. Public pages stream in under
 * (marketing)/loading.tsx and then reflow as the web fonts arrive, so the
 * browser's own fragment scroll can stop short (long terms pages) or not
 * happen at all (the /faqs → /how-it-works#faqs redirect). Re-scrolls on
 * every page change and once fonts are ready — unless the reader has already
 * scrolled. (The layout stays mounted between public pages, so running on mount
 * only left the footer's FAQs link at the top of /how-it-works — FB-56.)
 */
export function ScrollToHash() {
  const pathname = usePathname();
  useEffect(() => {
    let userScrolled = false;
    let landed = false;
    const mark = () => (userScrolled = true);
    window.addEventListener("wheel", mark, { passive: true, once: true });
    window.addEventListener("touchmove", mark, { passive: true, once: true });
    window.addEventListener("keydown", mark, { once: true });
    const go = () => {
      // Read each time: on a link click the address can update just after this runs.
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id || userScrolled) return;
      const target = document.getElementById(id);
      if (!target) return;
      landed = true;
      target.scrollIntoView({ block: "start" });
    };
    go();
    document.fonts?.ready.then(() => requestAnimationFrame(go));
    const t = window.setTimeout(go, 600);
    // A slow page may not have streamed in yet.
    const late = window.setTimeout(() => !landed && go(), 1800);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(late);
      window.removeEventListener("wheel", mark);
      window.removeEventListener("touchmove", mark);
      window.removeEventListener("keydown", mark);
    };
  }, [pathname]);
  return null;
}
