"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { HELP_CATEGORIES, HELP_FAQS, type FAQ } from "@/lib/help-centre";
import { FaqAnswer } from "@/components/site/SiteFaqList";

/**
 * The help centre on /how-it-works: search across every answer, or open one
 * of six categories (`?topic=` on the page opens one, for links from the
 * "three sides" cards and the role pages). Content is src/lib/help-centre.ts.
 */

const ICONS: Record<string, string> = { info: "i", chart: "▲", mic: "♪", people: "◉", layers: "≡", shield: "◆" };

type Tagged = FAQ & { c: number; i: number };
const ALL: Tagged[] = HELP_FAQS.flatMap((items, c) => items.map((f, i) => ({ ...f, c, i })));
// The Figma "popular" picks: what is LES, how it works, who can take part, will I get a discount.
const POPULAR: Tagged[] = [ALL.find((f) => f.c === 0 && f.i === 0), ALL.find((f) => f.c === 0 && f.i === 1), ALL.find((f) => f.c === 3 && f.i === 0), ALL.find((f) => f.c === 3 && f.i === 4)].filter(
  (f): f is Tagged => !!f,
);

function Row({ faq, label, open, onToggle, id }: { faq: FAQ; label?: string; open: boolean; onToggle: () => void; id: string }) {
  return (
    <div className="border-b border-[var(--color-les-line)] last:border-b-0">
      <h4>
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="flex w-full items-center gap-4 px-6 py-5 text-left"
        >
          <span className="min-w-0 flex-1">
            {label && <span className="mb-1 block text-[10px] uppercase tracking-[0.16em] text-[var(--color-les-teal)]">{label}</span>}
            <span className="text-base font-semibold text-[var(--color-les-cream)]">{faq.q}</span>
          </span>
          <span aria-hidden className="shrink-0 text-xl text-[var(--color-les-lime)]">
            {open ? "−" : "+"}
          </span>
        </button>
      </h4>
      {open && (
        <div id={id} role="region" aria-labelledby={`${id}-q`} className="px-6 pb-6">
          <FaqAnswer text={faq.a} />
        </div>
      )}
    </div>
  );
}

export function HelpCentre({ initialCategory = null }: { initialCategory?: number | null }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<number | null>(initialCategory);
  const [open, setOpen] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const results = useMemo(() => (q ? ALL.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q)) : []), [q]);
  const toggle = (id: string) => setOpen((cur) => (cur === id ? null : id));

  return (
    <div>
      {/* Search */}
      <div className="relative mb-8">
        <label htmlFor="faq-search" className="sr-only">
          Search frequently asked questions
        </label>
        <span aria-hidden className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[var(--color-les-muted)]">
          ⌕
        </span>
        <input
          id="faq-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(null);
          }}
          placeholder="Search frequently asked questions…"
          className="input h-14 w-full !pl-12 text-base"
        />
        <p className="mt-2 text-xs text-[var(--color-les-muted)]">Try a topic like discounts, surveys, privacy or campaigns.</p>
      </div>

      {/* Categories */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {HELP_CATEGORIES.map((c, i) => {
          const active = category === i && !q;
          return (
            <button
              key={c.title}
              type="button"
              aria-expanded={active}
              aria-controls="faq-content"
              onClick={() => {
                setCategory(active ? null : i);
                setQuery("");
                setOpen(null);
              }}
              className={`flex items-center gap-4 rounded-2xl border p-5 text-left transition-colors ${
                active
                  ? "border-[var(--color-les-lime)] bg-[var(--color-les-panel)]"
                  : "border-[var(--color-les-line)] bg-[var(--color-les-ink)] hover:border-[var(--color-les-lime)]"
              }`}
            >
              <span
                aria-hidden
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
                  active ? "bg-[var(--color-les-lime)] text-[var(--color-les-ink)]" : "border border-[var(--color-les-line)] text-[var(--color-les-lime)]"
                }`}
              >
                {ICONS[c.icon]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-[var(--color-les-cream)]">{c.title}</span>
                <span className="block text-xs text-[var(--color-les-muted)]">
                  {c.subtitle} · {HELP_FAQS[i].length} questions
                </span>
              </span>
              <span aria-hidden className="text-[11px] text-[var(--color-les-muted)]">
                {String(i + 1).padStart(2, "0")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Results / category */}
      <div id="faq-content" className="mt-8">
        {q ? (
          <div className="overflow-hidden rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)]">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--color-les-line)] px-6 py-4">
              <h3 className="les-poster text-[24px] text-[var(--color-les-cream)]">Search results</h3>
              <p role="status" className="text-sm text-[var(--color-les-muted)]">
                {results.length} {results.length === 1 ? "answer" : "answers"} found
              </p>
            </div>
            {results.length ? (
              results.map((f) => (
                <Row
                  key={`s-${f.c}-${f.i}`}
                  id={`search-${f.c}-${f.i}`}
                  faq={f}
                  label={HELP_CATEGORIES[f.c].title}
                  open={open === `search-${f.c}-${f.i}`}
                  onToggle={() => toggle(`search-${f.c}-${f.i}`)}
                />
              ))
            ) : (
              <div className="px-6 py-10 text-center">
                <p className="text-[var(--color-les-cream)]">No questions found for “{query.trim()}”.</p>
                <button type="button" onClick={() => setQuery("")} className="mt-3 text-sm text-[var(--color-les-lime)] underline">
                  Clear search and browse all topics
                </button>
              </div>
            )}
          </div>
        ) : category !== null ? (
          <div className="overflow-hidden rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)]">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-les-line)] px-6 py-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-les-teal)]">{HELP_CATEGORIES[category].title}</p>
                <h3 className="les-poster mt-1 text-[28px] text-[var(--color-les-cream)]">{HELP_CATEGORIES[category].heading}</h3>
                <p className="mt-1 text-xs text-[var(--color-les-muted)]">{HELP_FAQS[category].length} questions</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCategory(null);
                  setOpen(null);
                }}
                className="text-sm text-[var(--color-les-muted)] hover:text-[var(--color-les-lime)]"
              >
                Close ×
              </button>
            </div>
            {HELP_FAQS[category].map((f, i) => (
              <Row
                key={`c-${category}-${i}`}
                id={`faq-${category}-${i}`}
                faq={f}
                open={open === `faq-${category}-${i}`}
                onToggle={() => toggle(`faq-${category}-${i}`)}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Popular + still have a question */}
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-[var(--color-les-line)]">
          <div className="border-b border-[var(--color-les-line)] px-6 py-4">
            <h3 className="les-poster text-[24px] text-[var(--color-les-cream)]">
              <span className="text-[var(--color-les-lime)]">↗</span> Popular questions
            </h3>
            <p className="text-sm text-[var(--color-les-muted)]">A few things you might be wondering.</p>
          </div>
          {POPULAR.map((f, i) => (
            <Row key={`p-${i}`} id={`popular-${i}`} faq={f} open={open === `popular-${i}`} onToggle={() => toggle(`popular-${i}`)} />
          ))}
        </div>
        <div className="flex flex-col justify-between gap-6 rounded-2xl bg-[var(--color-les-lime)] p-8">
          <div>
            <h3 className="les-poster text-[32px] text-[var(--color-les-ink)]">Still have a question?</h3>
            <p className="mt-2 text-[var(--color-les-ink)]/75">Let&apos;s connect. We&apos;re here to help.</p>
          </div>
          <Link href="/contact" className="btn btn-dark h-[52px] px-8">
            Get in touch ↗
          </Link>
        </div>
      </div>
    </div>
  );
}
