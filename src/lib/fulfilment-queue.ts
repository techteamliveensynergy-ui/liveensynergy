/**
 * "Fulfilment forms to set up" (0104): a proposal still being agreed, with an
 * artist on it, whose fulfilment form the team hasn't marked ready. One rule,
 * shared by the admin overview tile and the Events → Partnered events filter
 * the tile opens, so the count and the list always agree.
 */
export const FULFILMENT_FILTER = "form_needed";

export function needsFulfilmentForm(
  e: { id: string; status: string; artist_profile_id: string | null },
  readyIds: Set<string>,
): boolean {
  return e.status === "in_progress" && !!e.artist_profile_id && !readyIds.has(e.id);
}
