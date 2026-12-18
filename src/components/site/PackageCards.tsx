import Link from "next/link";
import { PACKAGE_DETAILS, gbp, packageFeatures, type SitePackage } from "@/lib/site-packages";

/**
 * The three package cards + the custom/enterprise band (/brands, /packages).
 * Prices from campaign_packages; details from PACKAGE_DETAILS.
 */
export function PackageCards({
  fixed,
  custom,
  showDescription = false,
}: {
  fixed: SitePackage[];
  custom: SitePackage | null;
  showDescription?: boolean;
}) {
  return (
    <>
      {fixed.length > 0 && (
        <div className="mb-6 grid gap-6 md:grid-cols-3">
          {fixed.map((p) => {
            const detail = PACKAGE_DETAILS[p.slug];
            const accent = detail?.accent ?? "var(--color-les-lime)";
            return (
              <div
                key={p.slug}
                className="les-lift group relative flex flex-col gap-6 rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)] p-8 hover:[border-color:var(--pkg-accent)]"
                style={{ ["--pkg-accent" as string]: accent }}
              >
                {detail?.label && (
                  <span
                    className="absolute -top-3 left-8 rounded-full px-3 py-1 text-[length:calc((min(10px,var(--les-knee,9999px))_+_max(10px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold uppercase tracking-[0.16em] text-[var(--color-les-ink)]"
                    style={{ background: accent }}
                  >
                    {detail.label}
                  </span>
                )}
                <div className="flex items-start justify-between">
                  <p className="text-[length:calc((min(11px,var(--les-knee,9999px))_+_max(11px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] uppercase tracking-[0.18em]" style={{ color: accent }}>
                    {p.name}
                  </p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-les-line)] text-sm text-[var(--color-les-line)] transition-colors group-hover:[border-color:var(--pkg-accent)] group-hover:[color:var(--pkg-accent)]">
                    →
                  </span>
                </div>
                <p className="les-poster text-[length:calc((min(64px,var(--les-knee,9999px))_+_max(64px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-none text-[var(--color-les-cream)] lg:text-[length:calc((min(72px,var(--les-knee,9999px))_+_max(72px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))]">
                  {gbp(p.price_gbp!)}
                  <span className="ml-2 align-top font-sans text-xs font-normal tracking-normal text-[var(--color-les-muted)]">
                    + VAT
                  </span>
                </p>
                {showDescription && detail && (
                  <p className="text-sm leading-relaxed text-[var(--color-les-muted)]">{detail.description}</p>
                )}
                <ul className="flex flex-1 flex-col gap-2">
                  {packageFeatures(p).map((f) => (
                    <li key={f} className="flex items-center gap-3 text-sm text-[var(--color-les-muted)]">
                      <span className="h-1 w-1 shrink-0 rounded-full" style={{ background: accent }} />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/auth/sign-up?role=brand"
                  className="flex h-12 items-center justify-center rounded-lg border text-[length:calc((min(13px,var(--les-knee,9999px))_+_max(13px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] font-bold transition-colors group-hover:[background:var(--pkg-accent)] group-hover:[color:var(--color-les-ink)]"
                  style={{ borderColor: accent, color: accent }}
                >
                  Continue with {p.name} →
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {custom && (
        <div className="relative overflow-hidden rounded-2xl border border-[var(--color-les-line)] bg-[var(--color-les-panel)]">
          <span className="absolute inset-y-0 left-0 w-1 bg-[var(--color-les-lime)]" />
          <div className="flex flex-wrap items-center justify-between gap-8 px-8 py-8 md:px-10">
            <div>
              <p className="les-eyebrow mb-2">{custom.name}</p>
              <p className="les-poster text-[length:calc((min(48px,var(--les-knee,9999px))_+_max(48px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-none text-[var(--color-les-cream)]">
                {custom.min_price_gbp ? `From ${gbp(custom.min_price_gbp)}` : "Bespoke"}
                {custom.min_price_gbp ? (
                  <span className="ml-2 align-top font-sans text-xs font-normal tracking-normal text-[var(--color-les-muted)]">
                    + VAT
                  </span>
                ) : null}
              </p>
            </div>
            <p className="max-w-[400px] flex-1 text-[length:calc((min(15px,var(--les-knee,9999px))_+_max(15px_-_var(--les-knee,9999px),0px)_*_var(--les-head,1))_*_var(--les-type,1))] leading-relaxed text-[var(--color-les-muted)]">
              {custom.min_price_gbp ? `Custom campaigns from ${gbp(custom.min_price_gbp)}, or a` : "A"} bespoke brief
              tailored to your research needs. Contact Live En Synergy to discuss scope.
            </p>
            <Link
              href={`/contact?subject=${encodeURIComponent(`${custom.name} campaign`)}`}
              className="btn btn-ghost h-[52px] whitespace-nowrap px-8"
            >
              Discuss a campaign →
            </Link>
          </div>
        </div>
      )}
      <p className="mt-4 text-xs text-[var(--color-les-muted)]/70">
        All prices are exclusive of VAT. Participant figures are estimates of valid participation, not guaranteed
        response volumes. Campaigns are subject to applicable eligibility, quality-control and campaign conditions.
      </p>
    </>
  );
}
