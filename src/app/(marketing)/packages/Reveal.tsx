"use client";

import { useEffect } from "react";

/** Marks each [data-pk-reveal] element as revealed when it scrolls into view. */
export function Reveal() {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>("[data-pk-reveal]");
    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.setAttribute("data-revealed", "true"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-revealed", "true");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return null;
}
