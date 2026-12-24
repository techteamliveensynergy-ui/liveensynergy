import { SOCIAL_PLATFORMS, type SocialLinks, type SocialPlatform } from "@/lib/social-links";

const ICONS: Record<SocialPlatform, React.ReactNode> = {
  x: <path d="M4 4l11.7 16H20L8.3 4H4zm0 16l6.8-7M13.2 11L20 4" fill="none" stroke="currentColor" strokeWidth="1.8" />,
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="0.6" />
    </g>
  ),
  linkedin: (
    <path
      fill="currentColor"
      d="M4.5 9h3.2v11H4.5V9zm1.6-5.2a1.9 1.9 0 110 3.8 1.9 1.9 0 010-3.8zM10 9h3v1.6c.5-.9 1.7-1.9 3.5-1.9 3.2 0 3.8 2.1 3.8 4.8V20h-3.2v-5.8c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V20H10V9z"
    />
  ),
  youtube: (
    <g>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 9l5 3-5 3V9z" fill="currentColor" />
    </g>
  ),
};

/** Only the platforms an admin has given a link for. */
export function SocialIcons({ links }: { links: SocialLinks }) {
  const set = SOCIAL_PLATFORMS.filter((p) => links[p.key]);
  if (set.length === 0) return null;
  return (
    <ul className="mt-4 flex gap-3">
      {set.map((p) => (
        <li key={p.key}>
          <a
            href={links[p.key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Live En Synergy on ${p.label}`}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-les-line)] text-[var(--color-les-muted)] transition-colors hover:border-[var(--color-les-lime)] hover:text-[var(--color-les-lime)]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
              {ICONS[p.key]}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
