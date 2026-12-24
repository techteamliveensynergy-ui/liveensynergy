import type { Role } from "./constants";

export interface NavItem {
  href: string;
  label: string;
  icon: string; // emoji glyph for the MVP; swap for an icon set later
  /** Other path prefixes that should light this item up — pages that live
   *  outside its own folder (e.g. invoices under /dashboard/campaigns). */
  alsoActiveFor?: string[];
}

const COMMON_TOP: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "🏠" },
];

const COMMON_BOTTOM: NavItem[] = [
  { href: "/dashboard/notifications", label: "Notifications", icon: "🔔" },
  { href: "/dashboard/profile", label: "Profile", icon: "👤" },
  { href: "/dashboard/messages", label: "Messages", icon: "💬" },
  { href: "/dashboard/resources", label: "Repository", icon: "📚" },
  { href: "/dashboard/settings", label: "Settings", icon: "⚙️" },
];

const BY_ROLE: Record<Role, NavItem[]> = {
  brand: [
    // Split in two (13 Oct client notes) — what was asked for vs what's
    // running. The sidebar highlights the longest matching href, so
    // /dashboard/campaigns/live/* lights "Campaigns live", not "requests".
    { href: "/dashboard/campaigns", label: "Campaign requests", icon: "📥" },
    { href: "/dashboard/campaigns/live", label: "Campaigns live", icon: "📣" },
    // Not in the client's 13 Oct list — kept until they decide whether it
    // folds into Campaigns live.
    { href: "/dashboard/sponsored", label: "Partnered events", icon: "🤝" },
    { href: "/dashboard/discover", label: "Discover events", icon: "🔎" },
    // Every invoice in one place (13 Oct); an invoice's own page lives under
    // /dashboard/campaigns/invoices and lights this item.
    {
      href: "/dashboard/invoices",
      label: "Invoices",
      icon: "🧾",
      alsoActiveFor: ["/dashboard/campaigns/invoices"],
    },
    // Survey results across every campaign (13 Oct sidebar modules); a
    // survey's own results page lights this item.
    {
      href: "/dashboard/reports",
      label: "Reporting & analysis",
      icon: "📈",
      alsoActiveFor: ["/dashboard/survey-results"],
    },
  ],
  artist: [
    { href: "/dashboard/events", label: "My events", icon: "🎫" },
    { href: "/dashboard/sponsored", label: "Partnered events", icon: "🤝" },
    {
      href: "/dashboard/discover-campaigns",
      label: "Discover campaigns",
      icon: "🔎",
    },
    { href: "/dashboard/offers", label: "Partner offers", icon: "✨" },
    { href: "/dashboard/campaign-briefs", label: "Campaign briefs", icon: "📋" },
  ],
  event: [
    { href: "/dashboard/events", label: "My events", icon: "🎫" },
    { href: "/dashboard/sponsored", label: "Partnered events", icon: "🤝" },
    {
      href: "/dashboard/discover-campaigns",
      label: "Discover campaigns",
      icon: "🔎",
    },
    { href: "/dashboard/offers", label: "Partner offers", icon: "✨" },
    { href: "/dashboard/campaign-briefs", label: "Campaign briefs", icon: "📋" },
  ],
  audience: [
    { href: "/dashboard/discover", label: "Discover events", icon: "🔎" },
    { href: "/dashboard/participations", label: "My events", icon: "🎟️" },
    { href: "/dashboard/passport", label: "Event Passport", icon: "🎫" },
    { href: "/dashboard/rewards", label: "My rewards", icon: "🎁" },
  ],
  // Admin order follows the Admin Portal brief (9 Oct). Admin gets its own
  // full list (navForRole below) because Messages, Notifications, Profile,
  // Repository and Settings sit at specific places in it, not at the end.
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: "📊" },
    { href: "/dashboard/admin/users", label: "Users", icon: "👥" },
    { href: "/dashboard/admin/brands", label: "Brands", icon: "🏷️" },
    // Artists replaces Events in the nav; the events pages stay reachable
    // from Artists and from each live campaign.
    { href: "/dashboard/admin/artists", label: "Artists", icon: "🎤" },
    { href: "/dashboard/admin/artist-pending", label: "Waiting on artists", icon: "⏳" },
    { href: "/dashboard/admin/participants", label: "Participants", icon: "🎟️" },
    { href: "/dashboard/admin/marketing", label: "Marketing", icon: "💌" },
    { href: "/dashboard/admin/blog", label: "Blog", icon: "✍️" },
    { href: "/dashboard/admin/repository", label: "Repository content", icon: "🗂️" },
    { href: "/dashboard/admin/campaigns/intake", label: "Campaign requests", icon: "📥" },
    { href: "/dashboard/admin/campaigns", label: "Campaigns live", icon: "📣" },
    { href: "/dashboard/admin/surveys", label: "Surveys", icon: "📝" },
    { href: "/dashboard/admin/surveys/responses", label: "Survey responses", icon: "🔍" },
    { href: "/dashboard/admin/reports", label: "Reporting & analysis", icon: "📈" },
    { href: "/dashboard/admin/enquiries", label: "Enquiries", icon: "📨" },
    { href: "/dashboard/messages", label: "Messages", icon: "💬" },
    { href: "/dashboard/admin/feedback", label: "Feedback", icon: "🐞" },
    { href: "/dashboard/admin/notifications", label: "Notification setup", icon: "🛠️" },
    { href: "/dashboard/admin/plans", label: "Plans", icon: "💳" },
    { href: "/dashboard/admin/packages", label: "Packages", icon: "📦" },
    { href: "/dashboard/admin/invoices", label: "Invoices", icon: "🧾" },
    { href: "/dashboard/admin/settings/payments", label: "Payment settings", icon: "🔐" },
    { href: "/dashboard/admin/settings/email", label: "Email branding", icon: "✉️" },
    { href: "/dashboard/admin/settings/social", label: "Social links", icon: "🔗" },
    { href: "/dashboard/notifications", label: "Notifications", icon: "🔔" },
    { href: "/dashboard/profile", label: "Profile", icon: "👤" },
    { href: "/dashboard/resources", label: "Repository", icon: "📚" },
    { href: "/dashboard/settings", label: "Settings", icon: "⚙️" },
    { href: "/dashboard/admin/compliance", label: "Compliance & audit", icon: "🛡️" },
  ],
};

export function navForRole(role: Role): NavItem[] {
  // Admins are redirected off /dashboard onto /dashboard/admin, so the shared
  // "Overview" entry would be a dead duplicate of the admin one.
  if (role === "admin") {
    return BY_ROLE.admin;
  }
  return [...COMMON_TOP, ...BY_ROLE[role], ...COMMON_BOTTOM];
}

/** Nav hrefs that should only highlight on an exact match, not for children. */
export const EXACT_NAV_HREFS = new Set(["/dashboard", "/dashboard/admin"]);
