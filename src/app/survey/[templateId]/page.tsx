import type { ReactNode } from "react";
import { surveyIntroBrand } from "@/lib/survey-brand";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CompletedSurveyCard } from "@/components/surveys/CompletedSurveyCard";
import { SURVEY_ENDED_COPY, eventCapacity, surveyClosedReason } from "@/lib/event-safety";
import { rewardOutcomeFor } from "@/lib/survey-reward-lookup";
import { SURVEY_CLOSED_BODY, SURVEY_CLOSED_TITLE, atQuota, surveyCapacityState } from "@/lib/survey-capacity";
import { CapacityNotice } from "@/components/surveys/CapacityNotice";
import { createClient } from "@/lib/supabase/server";
import { SURVEY_NOT_OPEN_TITLE, surveyNotOpenBody, surveyOpenState } from "@/lib/campaign-opening";
import { Logo } from "@/components/ui/Logo";
import { formatDateTime } from "@/lib/format";
import type { SurveyQuestion, SurveyTemplate } from "@/lib/types";
import { surveyAppearance } from "@/lib/survey-media";
import { SurveyForm } from "@/app/dashboard/surveys/[templateId]/SurveyForm";
import { googleSignInEnabled, needsGoogleCompletion } from "@/lib/google-auth";
import { PublicSurveyForm, type PublicSurveyEvent, type SurveyPrefill } from "./PublicSurveyForm";

export const metadata = { title: "Survey" };

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="les-site les-dash les-print-light min-h-screen bg-[var(--color-mist)] px-4 py-10">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-8 flex justify-center">
          <Link href="/">
            <Logo />
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}

function StatusCard({ title, body }: { title: string; body: ReactNode }) {
  return (
    <div className="card p-8 text-center">
      <h1 className="font-display text-xl font-semibold text-[var(--color-ink)]">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">{body}</p>
    </div>
  );
}

/**
 * Public, link-shareable pre-event survey. Anyone can open the link, but a
 * response needs an account (client note, 4 Nov; 0109): a signed-out visitor
 * registers or signs in (email, or Google) first. A visitor who is already a
 * signed-in, registered participant for this campaign gets handed the existing
 * authenticated SurveyForm unchanged (same component the dashboard route
 * renders); everyone else answers through PublicSurveyForm. See supabase/migrations/0037_public_surveys.sql for
 * the eligibility split this mirrors.
 */
export default async function PublicSurveyPage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: template } = await supabase
    .from("survey_templates")
    .select("*")
    .eq("id", templateId)
    .maybeSingle();

  const tpl = template as SurveyTemplate | null;
  if (!tpl || tpl.status !== "published" || !tpl.is_public || tpl.kind !== "pre_event") {
    return (
      <Shell>
        <StatusCard
          title="Survey not available"
          body="This link doesn't match a live Live·En·Synergy survey. Ask the organiser for the current link."
        />
      </Shell>
    );
  }

  // Response cap (#8, #34): past the limit the form stays open with a notice
  // and the response waits for an admin (0083). Only a database without 0083
  // still refuses it, so only then is the closed screen shown up front.
  // Someone who already answered still sees "already completed".
  const capacity = await surveyCapacityState(supabase, templateId);
  const full = Boolean(capacity?.is_full && capacity.refusesWhenFull);

  // Upcoming → Open (0070): until the team opens the campaign, the survey
  // shows when it opens instead of a form the database would refuse. Admins
  // can still try it out (the database lets them through too).
  const openState = await surveyOpenState(supabase, templateId);
  if (!openState.is_open) {
    const { data: viewer } = user
      ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle<{ role: string }>()
      : { data: null };
    if (viewer?.role !== "admin") {
      return (
        <Shell>
          <StatusCard title={SURVEY_NOT_OPEN_TITLE} body={surveyNotOpenBody(openState.opens_at)} />
        </Shell>
      );
    }
  }

  // Welcome / thank-you picture: the survey's footer logo, else the campaign brand (0136).
  const introBrand = await surveyIntroBrand(supabase, templateId, {
    logoUrl: tpl.footer_logo_url,
    brandName: tpl.footer_brand_name,
  });

  let event: PublicSurveyEvent | null = null;
  if (tpl.campaign_id) {
    // A campaign can carry several sponsored_events rows (withdrawn
    // siblings, etc.) — take the most recent live one rather than assuming
    // exactly zero or one match, which .maybeSingle() requires.
    const { data: evRows } = await supabase
      .from("sponsored_events")
      .select("id, reference, name")
      .eq("campaign_id", tpl.campaign_id)
      .in("status", ["confirmed", "completed"])
      .order("created_at", { ascending: false })
      .limit(1);
    event = (evRows?.[0] as PublicSurveyEvent | undefined) ?? null;
  }
  // The event's public page (#48) — linked only when it's actually public.
  let eventPageHref: string | null = null;
  if (event) {
    const { data: isPublic } = await supabase.rpc("sponsored_event_is_public", { p_id: event.id });
    if (isPublic === true) eventPageHref = `/events/${event.id}`;
  }

  // Someone who has already answered sees their thank-you — and their discount
  // code — again, from the database (0111). This also is what a respondent sees
  // straight after submitting: the submit registers them, the page re-renders,
  // and without this the re-render fell through to the survey intro and the
  // code they had just been given disappeared (QA 5 Nov).
  if (user) {
    const { data: own } = await supabase.rpc("my_survey_response", { p_template_id: templateId });
    const answered = own as { submitted_at: string; passed: boolean } | null;
    if (answered?.submitted_at) {
      const [{ data: viewer }, { data: part }] = await Promise.all([
        supabase.from("profiles").select("role").eq("id", user.id).maybeSingle<{ role: string }>(),
        event
          ? supabase
              .from("participations")
              .select("id")
              .eq("sponsored_event_id", event.id)
              .eq("audience_profile_id", user.id)
              .maybeSingle<{ id: string }>()
          : Promise.resolve({ data: null }),
      ]);
      const registered = Boolean(part) && viewer?.role === "audience";
      // On the waitlist (0114): their answers are kept, the code waits for a place.
      const waitlisted =
        !registered && event && viewer?.role === "audience"
          ? (await eventCapacity(supabase, event.id))?.my_position != null
          : false;
      const reward =
        registered && event
          ? await rewardOutcomeFor(supabase, {
              templateId,
              eventId: event.id,
              userId: user.id,
              underReview: !answered.passed,
              heldForReview: false,
            })
          : waitlisted
            ? ({ status: "pending", reason: "waitlisted" } as const)
            : null;
      return (
        <Shell>
          <CompletedSurveyCard
            surveyTitle={tpl.title}
            submittedAt={formatDateTime(answered.submitted_at)}
            eventName={viewer?.role === "audience" ? (event?.name ?? null) : null}
            registered={registered}
            reward={reward}
          />
        </Shell>
      );
    }
  }

  // Closed for this person (0114): campaign over, event cancelled or past, or —
  // for someone not yet registered — the deadline passed or the event (and its
  // waitlist) is full. The database refuses the answer anyway; say so first.
  const closedReason = await surveyClosedReason(supabase, templateId);
  if (closedReason && closedReason !== "not_open") {
    const c = SURVEY_ENDED_COPY[closedReason];
    return (
      <Shell>
        <StatusCard title={c.title} body={c.body} />
      </Shell>
    );
  }

  // Already-registered participant taking their own campaign's survey via a
  // shared link — same eligibility check the dashboard route itself uses.
  if (user) {
    const { data: participationId } = await supabase.rpc("survey_participation_for", {
      p_template_id: templateId,
    });
    if (participationId) {
      const { data: existingResponse } = await supabase
        .from("survey_responses")
        .select("submitted_at")
        .eq("template_id", templateId)
        .eq("participation_id", participationId as string)
        .maybeSingle();

      if (existingResponse) {
        return (
          <Shell>
            <StatusCard
              title={`✓ You've already completed "${tpl.title}"`}
              body={`Submitted ${formatDateTime(existingResponse.submitted_at)}.`}
            />
          </Shell>
        );
      }

      if (full) {
        return (
          <Shell>
            <StatusCard title={SURVEY_CLOSED_TITLE} body={SURVEY_CLOSED_BODY} />
          </Shell>
        );
      }

      const { data: questionRows } = await supabase
        .from("survey_form_questions")
        .select("*")
        .eq("template_id", templateId)
        .order("order_index");
      const questions = (questionRows ?? []) as SurveyQuestion[];

      return (
        <Shell>
          <div className="mb-6 text-center">
            <h1 className="font-display text-2xl font-semibold text-[var(--color-ink)]">{tpl.title}</h1>
            {tpl.description && (
              <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{tpl.description}</p>
            )}
          </div>
          <CapacityNotice capacity={capacity} />
          <SurveyForm
            initiallyFull={atQuota(capacity)}
            templateId={tpl.id}
            questions={questions}
            introMessage={tpl.intro_message}
            showIntroGate={tpl.show_intro_gate}
            layoutMode={tpl.layout_mode}
            coverMediaUrl={tpl.cover_media_url}
            coverMediaType={tpl.cover_media_type}
            footerBrandName={tpl.footer_brand_name}
            footerTagline={tpl.footer_tagline}
            footerLogoUrl={tpl.footer_logo_url}
        introLogoUrl={introBrand.logoUrl}
        introLogoName={introBrand.name}
            accentColor={tpl.accent_color}
            backgroundImageUrl={tpl.background_image_url}
            typography={{
              fontScale: tpl.font_scale,
              fontFamily: tpl.font_family,
              questionTextColor: tpl.question_text_color,
              bodyTextColor: tpl.body_text_color,
            }}
            appearance={surveyAppearance(tpl)}
          />
        </Shell>
      );
    }
  }

  // Anonymous, or signed in without a participation yet.
  const { data: publicQuestionRows } = await supabase
    .from("survey_public_form_questions")
    .select("*")
    .eq("template_id", templateId)
    .order("order_index");
  const publicQuestions = (publicQuestionRows ?? []) as SurveyQuestion[];

  // Signed in but no participation yet — either a pre-existing account
  // taking a different campaign's survey, or one startSurveyAccount() just
  // created and redirected straight back here. Either way, pre-fill from
  // their own profile rather than asking again (owner-read RLS already
  // allows both selects — no policy change) — the "Implement Pre-fill"
  // action item.
  let prefill: SurveyPrefill | null = null;
  // Only an audience account is registered for the event when it submits; a
  // brand or artist opening the link is not (see registerAndRewardAfterSubmit).
  let isAudience = false;
  // An admin is always treated as verified (0074); everyone else must have confirmed their
  // address before answering (0108). Anonymous visitors have no account to confirm.
  let emailVerified = true;
  if (user) {
    const [{ data: profile }, { data: member }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, email, role, email_verified_at, terms_accepted_at")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("audience_members")
        .select("phone, phone_country_code")
        .eq("profile_id", user.id)
        .maybeSingle(),
    ]);
    // A Google account that never finished its sign-up (role + Terms) does that first.
    if (needsGoogleCompletion(user, profile)) {
      redirect(`/auth/complete?next=${encodeURIComponent(`/survey/${templateId}`)}&role=audience&locked=1`);
    }
    isAudience = profile?.role === "audience";
    emailVerified = profile?.role === "admin" || Boolean(profile?.email_verified_at);
    const name = (profile?.full_name ?? "").trim();
    const cut = name.lastIndexOf(" ");
    prefill = {
      firstName: cut > 0 ? name.slice(0, cut) : name,
      lastName: cut > 0 ? name.slice(cut + 1) : "",
      email: profile?.email ?? user.email ?? "",
      phone: member ? `${member.phone_country_code ?? ""}${member.phone ?? ""}`.trim() || null : null,
    };
  }
  // Set by startSurveyAccount() (src/app/survey/[templateId]/actions.ts) at
  // account-creation time — this account has a random password the
  // respondent never saw, so the thank-you screen offers to set a real one.
  const needsPassword = Boolean((user?.user_metadata as Record<string, unknown> | undefined)?.survey_account);

  if (full) {
    return (
      <Shell>
        <StatusCard title={SURVEY_CLOSED_TITLE} body={SURVEY_CLOSED_BODY} />
      </Shell>
    );
  }

  if (publicQuestions.length === 0) {
    return (
      <Shell>
        <StatusCard
          title="Survey not available"
          body="This survey doesn't have any questions yet. Check back soon."
        />
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mb-6 text-center">
        <h1 className="font-display text-2xl font-semibold text-[var(--color-ink)]">{tpl.title}</h1>
        {tpl.description && (
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{tpl.description}</p>
        )}
        {eventPageHref && (
          <Link href={eventPageHref} className="mt-2 inline-block text-sm font-semibold text-[var(--color-brand-dark)]">
            About this event and the ticket offer →
          </Link>
        )}
      </div>
      <CapacityNotice capacity={capacity} />
      <PublicSurveyForm
        initiallyFull={atQuota(capacity)}
        templateId={tpl.id}
        questions={publicQuestions}
        introMessage={tpl.intro_message}
        thankYouMessage={tpl.thank_you_message}
        event={event}
        isAuthenticated={Boolean(user)}
        isAudience={isAudience}
        emailVerified={emailVerified}
        needsPassword={needsPassword}
        googleEnabled={googleSignInEnabled()}
        prefill={prefill}
        showIntroGate={tpl.show_intro_gate}
        layoutMode={tpl.layout_mode}
        coverMediaUrl={tpl.cover_media_url}
        coverMediaType={tpl.cover_media_type}
        footerBrandName={tpl.footer_brand_name}
        footerTagline={tpl.footer_tagline}
        footerLogoUrl={tpl.footer_logo_url}
        introLogoUrl={introBrand.logoUrl}
        introLogoName={introBrand.name}
        accentColor={tpl.accent_color}
        backgroundImageUrl={tpl.background_image_url}
        typography={{
          fontScale: tpl.font_scale,
          fontFamily: tpl.font_family,
          questionTextColor: tpl.question_text_color,
          bodyTextColor: tpl.body_text_color,
        }}
        appearance={surveyAppearance(tpl)}
      />
    </Shell>
  );
}
