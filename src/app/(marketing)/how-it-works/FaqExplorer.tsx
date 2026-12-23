"use client";

import { useEffect, useState } from "react";
import { categories, faqs, type FAQ } from "./content";
import { FAQ_CATEGORY_EVENT } from "./FaqCategoryLink";
import { HiwIcon } from "./ui";

const pad = (n: number) => String(n).padStart(2, "0");

type IndexedFAQ = FAQ & { c: number; i: number };
const ALL_FAQS: IndexedFAQ[] = faqs.flatMap((items, c) => items.map((faq, i) => ({ ...faq, c, i })));
const POPULAR: IndexedFAQ[] = [
  { ...faqs[0][0], c: 0, i: 0 },
  { ...faqs[0][1], c: 0, i: 1 },
  { ...faqs[3][0], c: 3, i: 0 },
  { ...faqs[3][4], c: 3, i: 4 },
];

function FAQRow({
  faq,
  id,
  open,
  onClick,
  label,
}: {
  faq: FAQ;
  id: string;
  open: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <div className={`border-b border-white/12 ${open ? "bg-les-cream/[.025]" : ""}`}>
      <h4>
        <button
          type="button"
          id={`${id}-button`}
          aria-expanded={open}
          aria-controls={id}
          onClick={onClick}
          className="group flex min-h-17 w-full items-center justify-between gap-5 px-1 py-5 text-left md:min-h-14 md:py-4 text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-medium text-les-cream transition-colors hover:text-les-lime md:text-base"
        >
          <span>
            {label && <span className="mb-1 block text-xs tracking-wider text-les-lime">{label}</span>}
            {faq.q}
          </span>
          <span
            aria-hidden="true"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-lg ${
              open ? "border-les-lime! bg-les-lime text-les-ink" : "border-les-cream/20! text-[#bdc7bc]"
            }`}
          >
            {open ? "−" : "+"}
          </span>
        </button>
      </h4>
      {open && (
        <div
          id={id}
          role="region"
          aria-labelledby={`${id}-button`}
          className="max-w-3xl whitespace-pre-line px-1 pb-7 pr-8 text-sm leading-[1.85] text-[#bdc7bc]"
        >
          {faq.a}
        </div>
      )}
    </div>
  );
}

/** "How can we help?": search, six category tiles, the open category's questions, popular questions. */
export function FaqExplorer() {
  const [category, setCategory] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [openFAQ, setOpenFAQ] = useState<string | null>(null);

  // The "Three sides" cards above open their category here.
  useEffect(() => {
    function onCategory(e: Event) {
      const detail = (e as CustomEvent<number>).detail;
      setCategory(detail);
      setQuery("");
      setOpenFAQ(null);
    }
    window.addEventListener(FAQ_CATEGORY_EVENT, onCategory);
    return () => window.removeEventListener(FAQ_CATEGORY_EVENT, onCategory);
  }, []);

  const trimmed = query.toLowerCase().trim();
  const results = trimmed ? ALL_FAQS.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(trimmed)) : [];
  const toggleFAQ = (id: string) => setOpenFAQ(openFAQ === id ? null : id);

  return (
    <>
      <div className="mx-auto mt-9 flex max-w-[720px] md:mt-6 items-center gap-3 rounded-lg border border-les-cream/15! bg-[#17251b] px-5 focus-within:border-les-lime!">
        <HiwIcon name="search" className="text-les-lime" />
        <label htmlFor="hiw-faq-search" className="sr-only">
          Search frequently asked questions
        </label>
        <input
          id="hiw-faq-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpenFAQ(null);
          }}
          placeholder="Search frequently asked questions..."
          className="hiw-search min-h-15 md:min-h-13 min-w-0 flex-1 bg-transparent text-[16px] text-les-cream md:text-sm outline-none placeholder:text-[#a9b5a7]"
        />
        {query ? (
          <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="h-11 w-9 text-xl text-les-cream">
            ×
          </button>
        ) : (
          <span aria-hidden="true" className="hidden rounded border border-les-cream/15! px-1.5 py-0.5 text-xs text-les-muted sm:block">
            ?
          </span>
        )}
      </div>

      <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 md:mt-5 md:grid-cols-3">
        {categories.map((c, i) => {
          const active = category === i && !trimmed;
          return (
            <button
              type="button"
              key={c.title}
              aria-expanded={active}
              aria-controls="hiw-faq-content"
              onClick={() => {
                setCategory(category === i ? null : i);
                setQuery("");
                setOpenFAQ(null);
              }}
              className={`group rounded-lg border p-5 text-left transition-colors md:px-5 md:py-4 ${
                active
                  ? "border-les-lime! bg-[#24321b]"
                  : "border-les-cream/[.07]! bg-[#14231a] hover:border-les-lime/50! hover:bg-[#1b2c1d]"
              }`}
            >
              <div className="mb-6 flex justify-between md:mb-3">
                <HiwIcon name={c.icon} className="h-6 w-6 text-les-lime" />
                <span className="text-xs text-les-muted">{pad(i + 1)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-les-cream">{c.title}</h3>
                <HiwIcon name="diagonal" className="h-4 w-4 text-les-muted group-hover:text-les-lime" />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-les-muted">{c.subtitle}</p>
            </button>
          );
        })}
      </div>

      <div id="hiw-faq-content" className="mt-12 md:mt-10">
        {trimmed ? (
          <>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-condensed text-3xl font-semibold text-les-cream">Search results</h3>
              <p role="status" className="text-xs text-les-muted">
                {results.length} answers found
              </p>
            </div>
            {results.length ? (
              results.map((f) => {
                const id = `hiw-search-${f.c}-${f.i}`;
                return (
                  <FAQRow
                    key={id}
                    faq={f}
                    id={id}
                    label={categories[f.c].title}
                    open={openFAQ === id}
                    onClick={() => toggleFAQ(id)}
                  />
                );
              })
            ) : (
              <div className="rounded-lg border p-8 text-center">
                <HiwIcon name="search" className="mx-auto mb-4 h-8 w-8 text-les-lime" />
                <p className="text-les-cream">No questions found for “{query}”.</p>
                <p className="mt-3 text-sm text-les-muted">Try a topic like discounts, surveys, privacy or campaigns.</p>
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="mt-5 min-h-11 text-sm text-les-lime underline underline-offset-4"
                >
                  Clear search and browse all topics
                </button>
              </div>
            )}
          </>
        ) : category !== null ? (
          <>
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[.15em] text-les-lime">{categories[category].title}</p>
                <h3 className="font-condensed text-3xl font-semibold text-les-cream md:text-4xl">{categories[category].heading}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCategory(null);
                  setOpenFAQ(null);
                }}
                className="min-h-11 shrink-0 text-xs text-les-muted hover:text-les-lime"
              >
                Close ×
              </button>
            </div>
            <p className="mb-3 text-xs text-les-muted">{faqs[category].length} questions</p>
            {faqs[category].map((faq, i) => {
              const id = `hiw-faq-${category}-${i}`;
              return <FAQRow key={id} faq={faq} id={id} open={openFAQ === id} onClick={() => toggleFAQ(id)} />;
            })}
          </>
        ) : null}
      </div>

      <div className={category !== null || trimmed ? "mt-14" : "mt-2"}>
        <div className="mb-3 flex items-center gap-3">
          <span className="text-les-lime" aria-hidden="true">
            ↗
          </span>
          <h3 className="font-condensed text-3xl font-semibold text-les-cream">Popular questions</h3>
        </div>
        <p className="mb-4 text-sm text-les-muted">A few things you might be wondering.</p>
        {POPULAR.map((f, i) => {
          const id = `hiw-popular-${i}`;
          return <FAQRow key={id} faq={f} id={id} open={openFAQ === id} onClick={() => toggleFAQ(id)} />;
        })}
      </div>
    </>
  );
}
