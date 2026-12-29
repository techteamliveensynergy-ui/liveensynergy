import Link from "next/link";
import { LogoLoop } from "./site/LogoLoop";
import { SiteWordmark } from "./SiteWordmark";
import { SocialIcons } from "./site/SocialIcons";
import { publicSocialLinks } from "@/lib/social-links-server";
import { copyrightYear } from "@/lib/format";

const LINKS: { heading: string; items: { href: string; label: string }[] }[] = [
  {
    heading: "Platform",
    items: [
      { href: "/events", label: "Browse Events" },
      { href: "/audience", label: "For Audiences" },
      { href: "/artists", label: "For Artists & Organisers" },
      { href: "/brands", label: "For Brands" },
      { href: "/packages", label: "Packages" },
    ],
  },
  {
    heading: "Company",
    items: [
      { href: "/about", label: "About Us" },
      { href: "/how-it-works", label: "How It Works" },
      { href: "/how-it-works#faqs", label: "FAQs" },
      { href: "/blog", label: "Blog" },
      { href: "/auth/sign-up", label: "Getting Started" },
    ],
  },
  {
    heading: "Support",
    items: [
      { href: "/contact", label: "Contact Us" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/cookies", label: "Cookie Policy" },
    ],
  },
];

export async function SiteFooter() {
  const social = await publicSocialLinks();
  return (
    <footer className="border-t border-[var(--color-les-line)] bg-[var(--color-les-ink)]">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-10">
        <div>
          <SiteWordmark mark={false} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[var(--color-les-muted)]">
            <span className="les-poster block text-lg text-[var(--color-les-cream)]">Three Sides. One Synergy.</span>
            Connecting brands, artists, audiences and live experiences.
          </p>
          <LogoLoop />
          <SocialIcons links={social} />
        </div>
        {LINKS.map((col) => (
          <div key={col.heading}>
            <h4 className="les-eyebrow">{col.heading}</h4>
            <ul className="mt-4 space-y-2">
              {col.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-[var(--color-les-muted)] transition-colors hover:text-[var(--color-les-lime)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-[var(--color-les-line)]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-x-6 gap-y-2 px-5 py-5 text-xs text-[var(--color-les-muted)]/70 md:px-10">
          <p>© {copyrightYear()} Live En Synergy Ltd. All rights reserved.</p>
          <p>
            Made with <span className="text-[var(--color-les-coral)]">♥</span> for every artist, brand, and audience
            member.
          </p>
        </div>
      </div>
    </footer>
  );
}
