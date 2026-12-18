"use client";

import type { ReactNode } from "react";

export const FAQ_CATEGORY_EVENT = "hiw:faq-category";

/**
 * An in-page link to #faqs that also opens one FAQ category — the "Three
 * sides" cards. FaqExplorer listens for the event; the anchor still scrolls
 * (and works without JS).
 */
export function FaqCategoryLink({
  category,
  className,
  children,
}: {
  category: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href="#faqs"
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(FAQ_CATEGORY_EVENT, { detail: category }))}
    >
      {children}
    </a>
  );
}
