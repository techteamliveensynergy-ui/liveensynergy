"use client";

import { useEffect } from "react";

/**
 * Lands a `#fragment` link on its target. Public pages stream in under
 * (marketing)/loading.tsx and then reflow as the web fonts arrive, so the
 * browser's own fragment scroll can stop short (long terms pages) or not
 * happen at all (the /faqs → /how-it-works#faqs redirect). Re-scrolls on
 * mount and once fonts are ready — unless the reader has already scrolled.
 */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    let userScrolled = false;
    const mark = () => (userScrolled = true);
    window.addEventListener("wheel", mark, { passive: true, once: true });
    window.addEventListener("touchmove", mark, { passive: true, once: true });
    window.addEventListener("keydown", mark, { once: true });
    const go = () => {
      if (userScrolled) return;
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    };
    go();
    document.fonts?.ready.then(() => requestAnimationFrame(go));
    const t = window.setTimeout(go, 600);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("wheel", mark);
      window.removeEventListener("touchmove", mark);
      window.removeEventListener("keydown", mark);
    };
  }, []);
  return null;
}
