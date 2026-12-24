/**
 * The scrolling word band between sections (site design, #82). Pure CSS —
 * the track holds the words twice and slides by half its width, so the loop
 * is seamless. Stops for prefers-reduced-motion (globals.css).
 */
export function Marquee({ words, className = "py-4" }: { words: string[]; className?: string }) {
  const run = [...words, ...words, ...words];
  return (
    <div aria-hidden className={`overflow-hidden border-y border-[var(--color-les-line)] bg-[var(--color-les-ink)] ${className}`}>
      <div className="les-marquee-track flex whitespace-nowrap">
        {[...run, ...run].map((w, i) => (
          <span key={i} className="inline-flex items-center gap-6 px-6">
            <span className="les-poster text-[length:calc((min(48px,var(--les-knee,9999px))_+_max(48px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase leading-none text-[var(--color-les-line)]">{w}</span>
            <span className="text-[length:calc((min(32px,var(--les-knee,9999px))_+_max(32px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-none text-[var(--color-les-lime)]">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
