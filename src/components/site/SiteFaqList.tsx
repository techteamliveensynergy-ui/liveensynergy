/**
 * Numbered FAQ accordion for the public pages. <details>, so no client JS.
 * Answers may hold "\n\n" paragraphs and "• " list lines (help-centre copy).
 */
export function FaqAnswer({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-relaxed text-[var(--color-les-muted)]">
      {text.split(/\n\n+/).map((para, i) => {
        const lines = para.split("\n");
        const bullets = lines.filter((l) => l.startsWith("• "));
        const lead = lines.filter((l) => !l.startsWith("• "));
        return (
          <div key={i} className="space-y-2">
            {lead.length > 0 && <p>{lead.join(" ")}</p>}
            {bullets.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 marker:text-[var(--color-les-lime)]">
                {bullets.map((b) => (
                  <li key={b}>{b.slice(2)}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function SiteFaqList({ items, accent = "var(--color-les-lime)" }: { items: { q: string; a: string }[]; accent?: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--color-les-line)]">
      {items.map((f, i) => (
        <details key={f.q} className="group border-b border-[var(--color-les-line)] last:border-b-0 open:bg-[var(--color-les-panel)]">
          <summary className="flex cursor-pointer list-none items-center gap-5 px-6 py-5 [&::-webkit-details-marker]:hidden">
            <span className="shrink-0 text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] text-[var(--color-les-muted)]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0 flex-1 text-base font-semibold text-[var(--color-les-cream)]">{f.q}</span>
            <span className="shrink-0 text-xl transition-transform group-open:rotate-45" style={{ color: accent }}>
              +
            </span>
          </summary>
          <div className="px-6 pb-6 sm:pl-[3.4rem]">
            <FaqAnswer text={f.a} />
          </div>
        </details>
      ))}
    </div>
  );
}
