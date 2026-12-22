"use client";

import type { FormDraft } from "@/lib/drafts";
import { SaveDraftButton } from "@/components/ui/SaveDraftButton";
import { useActionState } from "react";
import { Field } from "@/components/ui/Field";
import { UrlInput, URL_HINT } from "@/components/ui/UrlInput";
import { VideoLinksField } from "@/components/ui/VideoLinksField";
import { FormSection } from "@/components/OnboardingShell";
import {
  ErrorBanner,
  OnboardingSubmit,
  SocialLinksGrid,
  SuccessBanner,
} from "@/components/onboarding/parts";
import { FileDrop } from "@/components/ui/FileDrop";
import { AVATAR_HINT, BANNER_HINT, MAX_BIO_CHARS } from "@/lib/upload-limits";
import { BRAND_CATEGORIES } from "@/lib/constants";
import { COUNTRIES } from "@/lib/countries";
import { UK_COUNTRY } from "@/lib/billing";
import type { Brand } from "@/lib/types";
import { saveBrand, type OnboardingState } from "../actions";

type Mode = "onboarding" | "profile";

export function BrandForm({
  mode = "onboarding",
  defaults,
  draft,
}: {
  mode?: Mode;
  defaults?: Partial<Brand>;
  /** A saved set-up draft to restore (#79). */
  draft?: FormDraft | null;
}) {
  const [state, formAction] = useActionState<OnboardingState, FormData>(
    saveBrand,
    {},
  );
  const d = defaults ?? {};
  const list = (v?: string[] | null) => (v ?? []).join(", ");

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="mode" value={mode} />
      <ErrorBanner error={state.error} />
      <SuccessBanner show={state.success} />

      <FormSection
        title="Account info & profile"
        description="This information helps us match you with the right artists and events."
      >
        <Field label="Brand name" htmlFor="brand_name" required>
          <input
            id="brand_name"
            name="brand_name"
            className="input"
            required
            placeholder="e.g. Fire Away"
            defaultValue={d.brand_name ?? ""}
          />
        </Field>

        <Field
          label="Brand profile description"
          htmlFor="description"
          hint={`Up to ${MAX_BIO_CHARS.toLocaleString("en-GB")} characters.`}
        >
          <textarea
            id="description"
            name="description"
            className="textarea"
            rows={5}
            maxLength={MAX_BIO_CHARS}
            placeholder="Tell us about your brand…"
            defaultValue={d.description ?? ""}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand logo" htmlFor="profile_image">
            <FileDrop
              name="profile_image"
              hint={AVATAR_HINT}
              currentUrl={d.logo_url ?? null}
              label="Drag your logo here"
            />
          </Field>
          <Field label="Banner image" htmlFor="banner">
            <FileDrop
              name="banner"
              hint={BANNER_HINT}
              currentUrl={d.banner_url ?? null}
              label="Drag your banner here"
            />
          </Field>
        </div>
        {/* Testing notes 7 Nov: "options to upload more images (brand assets)". */}
        <p className="-mt-2 rounded-xl bg-[var(--color-mist)] px-4 py-3 text-sm text-[var(--color-ink-soft)]">
          <span className="font-semibold text-[var(--color-ink)]">More brand assets?</span> Upload as many logos, product
          shots, brand guidelines and decks as you like under{" "}
          <a href="/dashboard/resources#my-files" className="font-semibold text-[var(--color-brand-dark)] underline">
            Repository → My files
          </a>{" "}
          once your profile is saved. Choose for each file whether only our team sees it or your partner artists do too.
        </p>

        <Field
          label="Brand video links"
          htmlFor="video_url"
          hint="Add as many as you like. YouTube and Vimeo links play right on your profile; anything else shows as a link."
        >
          <VideoLinksField defaultValues={d.video_urls ?? (d.video_url ? [d.video_url] : null)} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product category" htmlFor="product_category">
            <select
              id="product_category"
              name="product_category"
              className="select"
              defaultValue={d.product_category ?? ""}
            >
              <option value="" disabled>
                Select a category
              </option>
              {BRAND_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="If 'Other', please specify"
            htmlFor="product_category_other"
          >
            <input
              id="product_category_other"
              name="product_category_other"
              className="input"
              defaultValue={d.product_category_other ?? ""}
            />
          </Field>
        </div>

        <Field label="Website" htmlFor="website_url" hint={URL_HINT}>
          <UrlInput
            id="website_url"
            name="website_url"
            label="Your website link"
            defaultValue={d.website_url ?? ""}
          />
        </Field>
      </FormSection>

      <FormSection title="Social media links">
        <SocialLinksGrid
          fields={["instagram", "facebook", "youtube", "tiktok", "linkedin", "x"]}
          defaults={d.social_links}
        />
      </FormSection>

      <FormSection
        title="Additional information"
        description="Feeds our matching engine — only visible to you and the Live En Synergy team."
        private
      >
        <Field label="Brand mission & vision" htmlFor="mission_vision">
          <textarea
            id="mission_vision"
            name="mission_vision"
            className="textarea"
            defaultValue={d.mission_vision ?? ""}
          />
        </Field>
        <Field
          label="Target audience keywords"
          htmlFor="target_audience_keywords"
          hint="Comma separated — e.g. Urban 18–34, music & culture enthusiasts, foodie"
        >
          <input
            id="target_audience_keywords"
            name="target_audience_keywords"
            className="input"
            defaultValue={list(d.target_audience_keywords)}
          />
        </Field>
        <Field
          label="Keywords that define your brand"
          htmlFor="brand_keywords"
          hint="Comma separated — e.g. street vibe, fast paced, simplified solution"
        >
          <input
            id="brand_keywords"
            name="brand_keywords"
            className="input"
            defaultValue={list(d.brand_keywords)}
          />
        </Field>
        <Field
          label="Genres of artists / events you usually partner with"
          htmlFor="preferred_genres"
        >
          <input
            id="preferred_genres"
            name="preferred_genres"
            className="input"
            defaultValue={d.preferred_genres ?? ""}
          />
        </Field>
        <Field
          label="Preferred event partnership location"
          htmlFor="preferred_locations"
        >
          <input
            id="preferred_locations"
            name="preferred_locations"
            className="input"
            placeholder="City, Country"
            defaultValue={d.preferred_locations ?? ""}
          />
        </Field>
      </FormSection>

      <FormSection title="Partnership manager & contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Manager name" htmlFor="manager_name">
            <input
              id="manager_name"
              name="manager_name"
              className="input"
              defaultValue={d.manager_name ?? ""}
            />
          </Field>
          <Field label="Manager email" htmlFor="manager_email">
            <input
              id="manager_email"
              name="manager_email"
              type="email"
              className="input"
              defaultValue={d.manager_email ?? ""}
            />
          </Field>
          <Field label="Manager phone" htmlFor="manager_phone" required hint="Include the country code, e.g. +44 7911 123456">
            <input
              id="manager_phone"
              name="manager_phone"
              type="tel"
              required
              className="input"
              placeholder="+44 7911 123456"
              autoComplete="tel"
              defaultValue={d.manager_phone ?? ""}
            />
          </Field>
        </div>
        <Field label="Company address" htmlFor="company_address">
          <textarea
            id="company_address"
            name="company_address"
            className="textarea"
            defaultValue={d.company_address ?? ""}
          />
        </Field>
      </FormSection>

      <FormSection
        title="Billing details (for invoices)"
        description="We invoice the company named here. You can skip this for now, but we can't send your first invoice until the required fields are filled in."
      >
        <Field label="Legal company name" htmlFor="billing_legal_name">
          <input
            id="billing_legal_name"
            name="billing_legal_name"
            className="input"
            autoComplete="organization"
            placeholder="e.g. Fire Away Beverages Ltd"
            defaultValue={d.billing_legal_name ?? ""}
          />
        </Field>
        <Field
          label="Billing email"
          htmlFor="billing_email"
          hint="Where invoices are sent — often your accounts team."
        >
          <input
            id="billing_email"
            name="billing_email"
            type="email"
            className="input"
            defaultValue={d.billing_email ?? ""}
          />
        </Field>
        <Field label="Address line 1" htmlFor="billing_address_line1">
          <input
            id="billing_address_line1"
            name="billing_address_line1"
            className="input"
            autoComplete="address-line1"
            defaultValue={d.billing_address_line1 ?? ""}
          />
        </Field>
        <Field label="Address line 2" htmlFor="billing_address_line2">
          <input
            id="billing_address_line2"
            name="billing_address_line2"
            className="input"
            autoComplete="address-line2"
            defaultValue={d.billing_address_line2 ?? ""}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City" htmlFor="billing_city">
            <input
              id="billing_city"
              name="billing_city"
              className="input"
              autoComplete="address-level2"
              defaultValue={d.billing_city ?? ""}
            />
          </Field>
          <Field label="Postcode" htmlFor="billing_postcode">
            <input
              id="billing_postcode"
              name="billing_postcode"
              className="input"
              autoComplete="postal-code"
              defaultValue={d.billing_postcode ?? ""}
            />
          </Field>
          <Field label="Country" htmlFor="billing_country">
            <select
              id="billing_country"
              name="billing_country"
              className="select"
              defaultValue={d.billing_country ?? UK_COUNTRY}
            >
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="VAT number"
            htmlFor="vat_number"
            hint="If you're VAT registered — it appears on your invoices."
          >
            <input
              id="vat_number"
              name="vat_number"
              className="input"
              placeholder="e.g. GB123456789"
              defaultValue={d.vat_number ?? ""}
            />
          </Field>
        </div>
      </FormSection>

      <OnboardingSubmit
        label={mode === "profile" ? "Save changes" : "Finish & go to dashboard"}
        confirmSave={mode === "profile"}
        draftSlot={
          mode === "onboarding" ? (
            <SaveDraftButton kind="onboarding_brand" draft={draft} label="Save and finish later" />
          ) : undefined
        }
      />
    </form>
  );
}
