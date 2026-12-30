import type { User } from "@supabase/supabase-js";

/**
 * The brand onboarding: welcome cards and page hints. The words are the
 * client's ("Guide Cards", 29 Dec 2026), with the campaign page and change
 * request wording brought in line with the screens. What a brand has already
 * seen is kept on their account (auth user_metadata.brand_guide), so it follows
 * them across devices. It only hides help, so it being user-writable is fine.
 */
export interface GuideCard {
  /** The menu item the card points at (dashboard-nav.ts). */
  href: string;
  title: string;
  lead: string;
  body: string;
}

export const WELCOME_CARDS: GuideCard[] = [
  { href: "/dashboard", title: "Overview", lead: "Your campaign command centre.", body: "Get a quick snapshot of your activity on Live En Synergy. Keep track of your campaigns, requests, partnered events and other important updates, all in one place." },
  { href: "/dashboard/campaigns", title: "Campaign requests", lead: "Your starting point for new campaigns.", body: "Find and manage your campaign requests. Follow the progress of your submissions and keep track of requests as they move towards becoming live campaigns." },
  { href: "/dashboard/campaigns/live", title: "Campaigns live", lead: "Your active campaigns, all in one place.", body: "View the campaigns currently running on Live En Synergy. Keep an eye on campaign activity and access the details of each live campaign." },
  { href: "/dashboard/sponsored", title: "Partnered events", lead: "The events you're working with.", body: "Explore the events connected to your brand campaigns. Keep track of your event partnerships and the associated campaign information." },
  { href: "/dashboard/discover", title: "Discover events", lead: "Find your next event partnership.", body: "Explore events and artists on Live En Synergy that could be a great fit for your brand. Discover opportunities to connect with live audiences through meaningful partnerships." },
  { href: "/dashboard/invoices", title: "Invoices", lead: "Keep your payments organised.", body: "Access your campaign invoices and payment information. Find the relevant billing details and keep track of your campaign-related financial records." },
  { href: "/dashboard/reports", title: "Reporting & analysis", lead: "Turn audience feedback into valuable insights.", body: "Explore the results of your campaigns through reports, charts and audience feedback. Understand what people think, identify trends and discover insights that can help inform your brand decisions." },
  { href: "/dashboard/notifications", title: "Notifications", lead: "Stay up to date.", body: "Receive important updates about your campaign requests, live campaigns, event partnerships and other account activity. Check here regularly so you don't miss anything important." },
  { href: "/dashboard/profile", title: "Profile", lead: "Tell us about your brand.", body: "Manage your brand profile and business information. Keep your details up to date so we can make your experience on Live En Synergy as smooth as possible." },
  { href: "/dashboard/messages", title: "Messages", lead: "Your direct line of communication.", body: "Keep campaign-related conversations and important communications in one place. Stay connected with the Live En Synergy team whenever you need assistance or have something to discuss." },
  { href: "/dashboard/resources", title: "Repository", lead: "Your campaign resources, together in one place.", body: "Access your available campaign-related resources, documents and materials. A convenient place to keep track of the information you need throughout your partnership." },
  { href: "/dashboard/settings", title: "Settings", lead: "Make your account work for you.", body: "Manage your account preferences and available settings. Keep your account information and preferences up to date." },
];

export const PAGE_HINTS = {
  requests: {
    title: "New request: send us your campaign proposal",
    points: [
      "Give details such as your campaign objectives, the questions you want to ask the audience, the type of event you'd like to partner with and your budget range.",
    ],
  },
  live: {
    title: "Your campaigns",
    points: [
      "The list of campaigns currently running on Live En Synergy.",
      "Progress: track your campaign and see which stage it is at.",
      "View campaign: open it to see everything about that campaign.",
    ],
  },
  campaign: {
    title: "What's on this page",
    points: [
      "Overview: your campaign's title, current status and progress.",
      "Order form, invoices and events: click any item to see the details.",
      "Surveys & reports: preview your survey links, see results once participation is complete, and read each published report.",
      "Campaign details: your original request and the information you sent with it.",
    ],
  },
  events: {
    title: "Your partnerships",
    points: [
      "Confirmed partnerships and partnerships awaiting agreement are listed here.",
      "Open one for the live campaign details (order form, survey links, participants, discount codes and results) and the event details (name, date, venue, category, ticket price).",
      "You'll also find both parties' Terms & Conditions status, the agreed social media posts with proof of posting, and your discount codes.",
      "Need something different? Use Request a change on the partnership.",
    ],
  },
  repository: {
    title: "Welcome to your Repository",
    points: [
      "Upload and manage your brand assets, including logos, brand guidelines, presentations and other supporting materials.",
      "Upload: choose a file, give it a recognisable title and add notes if helpful. Images, PDFs and documents, up to 4 MB per file.",
      "Give clear titles, such as Brand Logo Pack, Brand Guidelines 2026 or Product Presentation.",
      "Add notes to explain what a file contains, how it should be used or any important instructions.",
      "Choose who can open each file: our team and your partner artists, or only the Live En Synergy team.",
    ],
  },
} as const;

export type HintKey = keyof typeof PAGE_HINTS;

export interface GuideState {
  tour?: boolean;
  hints?: string[];
}

export function guideState(user: Pick<User, "user_metadata"> | null | undefined): GuideState {
  const raw = user?.user_metadata?.brand_guide as GuideState | undefined;
  return raw && typeof raw === "object" ? raw : {};
}
