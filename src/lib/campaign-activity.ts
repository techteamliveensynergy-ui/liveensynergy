import type { SupabaseClient } from "@supabase/supabase-js";
import { csvCell, csvDateTime, CSV_BOM } from "./csv";

/**
 * Campaign activity log (0134): the admin-only, append-only timeline of a
 * campaign — order form, invoice and payment, each suggested event, fulfilment
 * form, surveys and status changes — with who did each step (name, email, role
 * frozen at the time) and when. Written only by database triggers; this module
 * reads it for the admin campaign page and the CSV download.
 */

export interface CampaignActivityRow {
  id: number;
  campaign_id: string;
  sponsored_event_id: string | null;
  invoice_id: string | null;
  action: string;
  actor_id: string | null;
  actor_role: string | null;
  actor_name: string | null;
  actor_email: string | null;
  detail: Record<string, unknown>;
  occurred_at: string;
  recorded_at: string;
  backfilled: boolean;
}

const LABELS: Record<string, string> = {
  "campaign.created": "Campaign created",
  "campaign.converted_from_request": "Converted from the brand's campaign request",
  "campaign.payment_gate_opened": "Campaign opened for matching (payment gate cleared)",
  "campaign.payment_waived": "Payment waived",
  "campaign.opening_set": "Opening to the audience set",
  "campaign.opening_reset": "Opening to the audience reset",
  "campaign.status_changed": "Campaign status changed",
  "order_form.created": "Order form created",
  "order_form.sent": "Order form sent to brand",
  "order_form.resent": "Order form re-sent to brand",
  "order_form.changes_requested": "Brand requested order form changes",
  "order_form.approved": "Order form approved by brand",
  "order_form.status_changed": "Order form status changed",
  "invoice.drafted": "Invoice drafted",
  "invoice.sent": "Invoice sent",
  "invoice.resent": "Invoice re-sent",
  "invoice.paid": "Invoice paid",
  "invoice.cancelled": "Invoice cancelled / voided",
  "invoice.refunded": "Refund issued",
  "invoice.status_changed": "Invoice status changed",
  "stripe.webhook": "Stripe webhook received",
  "event.suggested": "Event suggested",
  "event.brand_agreed": "Brand agreed to the event",
  "event.brand_agreement_cleared": "Brand agreement cleared",
  "event.artist_agreed": "Artist agreed to the event",
  "event.artist_agreement_cleared": "Artist agreement cleared",
  "event.confirmed": "Event confirmed (both agreed)",
  "event.withdrawn": "Event suggestion withdrawn",
  "event.cancelled": "Event cancelled by the team",
  "event.completed": "Event completed",
  "event.status_changed": "Event status changed",
  "event.codes_confirmed": "Discount codes confirmed by artist",
  "event.codes_reopened": "Discount codes reopened",
  "event.change_requested": "Change requested",
  "event.change_resolved": "Change request answered",
  "event.cancellation_requested": "Cancellation requested",
  "event.cancellation_declined": "Cancellation request declined",
  "fulfilment.sent": "Fulfilment form sent to artist",
  "fulfilment.artist_consented": "Artist consented to the fulfilment form",
  "survey.created": "Survey created",
  "survey.published": "Survey published",
  "survey.archived": "Survey archived",
  "survey.unpublished": "Survey unpublished",
  "survey.status_changed": "Survey status changed",
};

const CATEGORY: Record<string, string> = {
  campaign: "Campaign",
  order_form: "Order form",
  invoice: "Invoice & payment",
  stripe: "Invoice & payment",
  event: "Events",
  fulfilment: "Fulfilment",
  survey: "Survey",
};

export const activityLabel = (action: string) => LABELS[action] ?? action;
export const activityCategory = (action: string) => CATEGORY[action.split(".")[0]] ?? "Other";

const str = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));
const gbp = (v: unknown) => (v === null || v === undefined || v === "" ? null : `£${Number(v).toFixed(2)}`);

export interface ResolvedActor {
  name: string | null;
  email: string | null;
  /** admin | brand | artist | … | system | not recorded */
  role: string;
  /** For display: "Name <email> · role", "Admin — name not recorded", … */
  label: string;
}

const ROLE_ONLY: Record<string, string> = { admin: "Admin", brand: "Brand", artist: "Artist" };

/**
 * Who did a step. Live rows carry the actor frozen by the trigger. Rows
 * reconstructed by 0134's backfill often have no stored person; where how the
 * app works makes the *role* certain, say so ("Admin — name not recorded")
 * rather than guess a name (client, 1 Dec):
 *   - converted from request: only admins convert; and the campaign created by
 *     that conversion, and an invoice drafted in the same action (≤ 2 min);
 *   - survey created / published: the survey builder is admin-only;
 *   - order form changes requested: only the brand can;
 *   - Stripe webhooks / invoices paid via Stripe: the system.
 * Anything else stays "Not recorded" — e.g. an old event suggestion could have
 * been made by a brand or an artist under the old model.
 */
export function resolveActor(r: CampaignActivityRow, all: CampaignActivityRow[]): ResolvedActor {
  if (r.actor_role === "system") return { name: null, email: null, role: "system", label: "System (automatic / Stripe)" };
  if (r.actor_name || r.actor_email) {
    const who = [r.actor_name, r.actor_email && `<${r.actor_email}>`].filter(Boolean).join(" ");
    return { name: r.actor_name, email: r.actor_email, role: r.actor_role ?? "", label: r.actor_role ? `${who} · ${r.actor_role}` : who };
  }
  const roleOnly = (role: string): ResolvedActor => ({
    name: null,
    email: null,
    role,
    label: `${ROLE_ONLY[role] ?? role} — name not recorded`,
  });
  if (r.backfilled) {
    const converted = all.some((x) => x.action === "campaign.converted_from_request");
    const createdAt = all.find((x) => x.action === "campaign.created")?.occurred_at;
    const nearCreation =
      createdAt !== undefined && Math.abs(new Date(r.occurred_at).getTime() - new Date(createdAt).getTime()) <= 2 * 60_000;
    switch (r.action) {
      case "stripe.webhook":
        return { name: null, email: null, role: "system", label: "System (automatic / Stripe)" };
      case "invoice.paid":
        if (r.detail?.paid_source === "stripe") return { name: null, email: null, role: "system", label: "System (automatic / Stripe)" };
        break;
      case "campaign.converted_from_request":
        return roleOnly("admin");
      case "campaign.created":
        if (converted) return roleOnly("admin");
        break;
      case "invoice.drafted":
        if (converted && nearCreation) return roleOnly("admin");
        break;
      case "survey.created":
      case "survey.published":
        return roleOnly("admin");
      case "order_form.changes_requested":
        return roleOnly("brand");
    }
  }
  return { name: null, email: null, role: "not recorded", label: "Not recorded" };
}

/** One-line summary of the detail, for the page and the CSV "Details" column. */
export function activitySummary(r: Pick<CampaignActivityRow, "action" | "detail">): string {
  const d = r.detail ?? {};
  const parts: (string | null)[] = [];
  if (d.event) parts.push(`${d.event}${d.event_reference ? ` (${d.event_reference})` : ""}`);
  if (d.order_form) parts.push(String(d.order_form));
  if (d.survey) parts.push(`${d.survey}${d.kind ? ` (${String(d.kind).replace("_", "-")})` : ""}`);
  if (d.invoice) parts.push(String(d.invoice));
  if (r.action === "invoice.refunded") parts.push(gbp(d.refund_gbp) && `refund ${gbp(d.refund_gbp)}`);
  else if (d.amount_gbp !== undefined) parts.push(gbp(d.amount_gbp));
  if (d.paid_source) parts.push(`paid via ${d.paid_source}`);
  if (d.payment_method) parts.push(`method ${d.payment_method}`);
  if (d.stripe_payment_intent_id) parts.push(`payment intent ${d.stripe_payment_intent_id}`);
  if (d.stripe_charge_id) parts.push(`charge ${d.stripe_charge_id}`);
  if (d.stripe_credit_note_id) parts.push(`credit note ${d.stripe_credit_note_id}`);
  if (r.action === "stripe.webhook") parts.push(str(d.type), d.stripe_event_id ? `event ${d.stripe_event_id}` : null);
  if (d.from && d.to) parts.push(`${d.from} → ${d.to}`);
  if (d.via) parts.push(`via ${d.via}`);
  if (d.opens_at) parts.push(`opens ${new Date(String(d.opens_at)).toLocaleString("en-GB", { timeZone: "Europe/London" })}`);
  if (d.requester_role) parts.push(`by the ${d.requester_role}`);
  if (d.reason) parts.push(`reason: ${d.reason}`);
  if (d.note) parts.push(`note: ${d.note}`);
  if (d.admin_note) parts.push(`team note: ${d.admin_note}`);
  return parts.filter(Boolean).join(" · ");
}

/** Every activity row for a campaign, oldest first (paged past the 1000-row API cap). */
export async function loadCampaignActivity(supabase: SupabaseClient, campaignId: string) {
  const rows: CampaignActivityRow[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("campaign_activity")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("occurred_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) return { rows, error: error.message };
    rows.push(...((data ?? []) as CampaignActivityRow[]));
    if (!data || data.length < PAGE) break;
  }
  return { rows, error: null as string | null };
}

const CSV_HEADER = [
  "Date & time (UK)",
  "Timestamp (UTC)",
  "Area",
  "Action",
  "Event",
  "Event reference",
  "Invoice",
  "Amount (GBP)",
  "Paid via",
  "Payment method",
  "Stripe invoice ID",
  "Stripe payment intent ID",
  "Stripe charge ID",
  "Stripe credit note ID",
  "Stripe event ID",
  "Reason / note",
  "Actor name",
  "Actor email",
  "Actor role",
  "Details",
  "Source",
  "Log ID",
];

export function campaignActivityCsv(rows: CampaignActivityRow[]): string {
  const lines = [CSV_HEADER.map(csvCell).join(",")];
  for (const r of rows) {
    const d = r.detail ?? {};
    const who = resolveActor(r, rows);
    const reason = [d.reason, d.note, d.admin_note].filter(Boolean).join(" · ");
    lines.push(
      [
        csvDateTime(r.occurred_at),
        new Date(r.occurred_at).toISOString(),
        activityCategory(r.action),
        activityLabel(r.action),
        str(d.event),
        str(d.event_reference),
        str(d.invoice),
        r.action === "invoice.refunded" ? str(d.refund_gbp) : str(d.amount_gbp),
        str(d.paid_source),
        str(d.payment_method),
        str(d.stripe_invoice_id),
        str(d.stripe_payment_intent_id),
        str(d.stripe_charge_id),
        str(d.stripe_credit_note_id),
        str(d.stripe_event_id),
        reason || null,
        who.role === "system" ? "System" : (who.name ?? (who.role === "not recorded" ? "Not recorded" : "Name not recorded")),
        who.email,
        who.role,
        activitySummary(r),
        r.backfilled ? "Reconstructed from stored data" : "Recorded live",
        r.id,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return CSV_BOM + lines.join("\r\n") + "\r\n";
}
