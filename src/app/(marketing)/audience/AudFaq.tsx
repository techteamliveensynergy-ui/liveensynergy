"use client";

import { useState } from "react";

/** One-open-at-a-time accordion for the Audiences page FAQs. */
export function AudFaq({ items }: { items: ReadonlyArray<readonly [string, string]> }) {
  const [open, setOpen] = useState(-1);

  return (
    <div className="aud-faq-list">
      {items.map(([question, answer], index) => {
        const isOpen = open === index;
        const id = `aud-faq-${index}`;
        return (
          <article className="aud-faq-item" data-open={isOpen} key={question}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? -1 : index)}
              >
                <span className="aud-faq-num">0{index + 1}</span>
                <span className="aud-faq-q">{question}</span>
                <span className="aud-faq-symbol" aria-hidden>
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            <div className="aud-faq-answer" id={id} aria-hidden={!isOpen}>
              <p>{answer}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
