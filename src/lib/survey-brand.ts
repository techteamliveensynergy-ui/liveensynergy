import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The picture and name shown on a survey's welcome and thank-you screens: the
 * survey's own footer logo/brand if set, else the campaign brand's public name
 * and logo (survey_brand(), 0136). A database without 0136 just falls back to
 * the footer values.
 */
export async function surveyIntroBrand(
  supabase: SupabaseClient,
  templateId: string,
  footer: { logoUrl: string | null | undefined; brandName: string | null | undefined },
): Promise<{ logoUrl: string | null; name: string | null }> {
  type Brand = { brand_name?: string | null; logo_url?: string | null };
  let brand: Brand | null = null;
  try {
    const { data, error } = await supabase.rpc("survey_brand", { p_template_id: templateId });
    if (!error && data) brand = data as Brand;
  } catch {
    // A database without 0136: footer values only.
  }
  return {
    logoUrl: footer.logoUrl || brand?.logo_url || null,
    name: footer.brandName || brand?.brand_name || null,
  };
}
