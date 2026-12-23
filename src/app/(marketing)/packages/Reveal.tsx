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
      // Not a share of the element: on a phone a section can be several screens
      // tall, and 14% of it was hundreds of pixels of blank page.
      { threshold: 0, rootMargin: "0px 0px -10% 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return null;
}
