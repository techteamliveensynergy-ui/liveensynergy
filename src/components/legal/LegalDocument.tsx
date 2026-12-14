import type { ReactNode } from "react";
import type { LegalDoc, TocEntry } from "@/lib/legal-doc";

/**
 * A full legal document with its contents column: the Terms of Service per
 * party and the Privacy Policy share it. `doc` comes from renderLegalDoc().
 * `nav` sits above the header (links between documents); `summary` is the
 * optional "In short" box.
 */
export function LegalDocument({
  doc,
  eyebrow,
  title,
  nav,
  summary,
  contactLine,
}: {
  doc: LegalDoc;
  eyebrow: string;
  title: string;
  nav?: ReactNode;
  summary?: string[];
  contactLine: string;
}) {
  return (
    <>
      {nav}
      <header className="mt-8 border-b border-[var(--color-les-line)] pb-8">
        <p className="les-eyebrow">{eyebrow}</p>
        <h1 className="mt-2 text-4xl text-[var(--color-ink)] md:text-6xl">{title}</h1>
        <p className="mt-3 text-sm text-[var(--color-ink-soft)]">
          {[doc.version && `Version ${doc.version}`, doc.updated && `Last updated ${doc.updated}`, "Live En Synergy Ltd"]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {summary && summary.length > 0 && (
          <div className="mt-6 rounded-xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-ink-soft)]">In short</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--color-ink-soft)]">
              {summary.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-[var(--color-ink-soft)]/80">
              This summary is for convenience; the full document below is what applies.
            </p>
          </div>
        )}
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[260px_1fr]">
        {/* Contents — collapsed on phones, a sticky column on desktop */}
        <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
          <details className="rounded-xl border border-[var(--color-les-line)] p-4 lg:hidden">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-ink-soft)]">
              Contents ({doc.toc.length})
            </summary>
            <Toc entries={doc.toc} />
          </details>
          <nav aria-label="Contents" className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-ink-soft)]">Contents</p>
            <Toc entries={doc.toc} />
          </nav>
        </aside>

        <article className="legal-prose min-w-0" dangerouslySetInnerHTML={{ __html: doc.html }} />
      </div>

      <p className="mt-16 border-t border-[var(--color-les-line)] pt-6 text-sm text-[var(--color-ink-soft)]">
        {contactLine}{" "}
        <a href="mailto:legal@liveensynergy.com" className="text-[var(--color-les-lime)] underline">
          legal@liveensynergy.com
        </a>
      </p>
    </>
  );
}

function Toc({ entries }: { entries: TocEntry[] }) {
  return (
    <ol className="mt-3 space-y-1 text-sm">
      {entries.map((e) => (
        <li key={e.id} className={e.level === 3 ? "pl-3" : "mt-3 first:mt-0"}>
          <a
            href={`#${e.id}`}
            className={`block py-0.5 hover:text-[var(--color-les-lime)] ${
              e.level === 2 ? "font-semibold text-[var(--color-ink)]" : "text-[var(--color-ink-soft)]"
            }`}
          >
            {e.text}
          </a>
        </li>
      ))}
    </ol>
  );
}
