# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install       # install dependencies
npm run dev        # start dev server (Next.js, localhost:3000)
npm run build       # production build
npm run start       # run the production build
npm run typecheck    # tsc --noEmit
```

`npm run lint` is **not usable** — the repo has no ESLint config, so `next lint`
drops into an interactive setup prompt and lints nothing. Treat it as absent.
`npm run typecheck` alone is not enough before shipping: `next build` catches
route-level and server/client boundary errors that `tsc` doesn't.

### Playwright

There is no `test` script; run the suite directly. The specs are **evidence
capture for client review**, not an assertion suite — most of what they do is
drive a role's screens and write screenshots + a `manifest.json` under
`docs/client-review/screenshots` or `docs/standup-2026-08-10/screenshots`.

Run against a **production build**, not `npm run dev` — dev-mode per-route
compilation takes 60–90s a page and blows the Playwright timeouts.

```bash
npm run build && npm run start

# every functional project — this is the pre-push check (L10)
npx playwright test --project=brand --project=artist \
  --project=s0810-admin --project=s0810-brand \
  --project=s0810-artist --project=s0810-audience

npx playwright test --project=standup-video   # 3 Aug walkthrough video
npx playwright test --project=s0810-video     # 10 Aug walkthrough video
npx playwright test --project=audience-video  # signed-out audience journey
npx playwright test --project=public-nav      # every public link clicks through (read-only;
                                              # PUBLIC_NAV_URL=<origin> to run against a deploy)
```

Both walkthrough projects record against the **deployed** site by default and
are read-only by design for that reason — they open dialogs and panels without
submitting. Playwright writes the video under `test-results/…/video.webm`; copy
it into `docs/` by hand (see `docs/standup-2026-08-10/video/`). Shared captions,
title cards and sign-in live in `tests/walkthrough-kit.ts`.

- ⚠️ **Don't run bare `npx playwright test`.** It also runs `standup-video`,
  which points at the **deployed** site by default (`WALKTHROUGH_URL`
  overrides), and `audience-video`, which creates an account.
- `workers: 1`, `fullyParallel: false` on purpose — captures build on state the
  previous ones set up. The `s0810-*` projects are chained
  admin → brand → artist → audience for the same reason: the admin draw and the
  campaign relay set up what the later ones read.
- `tests/auth.setup.ts` (the `setup` project) signs all four QA accounts in and
  writes `tests/.auth/*.json`. `audience-video` deliberately has no
  storageState — it starts from account creation.
- `tests/helpers.ts` reads `.env.local` itself (Playwright doesn't load it).
  `createConfirmedUser()` needs `SUPABASE_SERVICE_ROLE_KEY`, which is **not**
  currently in `.env.local`; nothing in `src/` uses it. `writeHandoff` /
  `readHandoff` pass a fact from one project to the next — used so the admin
  project can give the brand project an id the brand must not be able to
  discover for itself.
- Some specs consume fixture state (the draw empties its pool, `B3` writes a
  campaign suggestion). Re-running from clean means resetting those rows; the
  10 Aug tracker records which.
- ⚠️ Running `brand` / `artist` **overwrites the committed screenshots** in
  `docs/client-review/screenshots/`, which are the evidence for the 24–25 Jul
  review. If you only wanted to check the specs still pass,
  `git checkout -- docs/client-review/screenshots/` afterwards — otherwise the
  July review's evidence silently becomes a picture of today's app.

### Database

Schema lives in `supabase/migrations/*.sql`, applied in numeric order. Apply via
the Supabase SQL editor, the Supabase MCP `apply_migration`, or:

```bash
supabase db push
```

Env vars go in `.env.local` (copy from `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server-only),
`NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY` / `EMAIL_FROM` / `RESEND_WEBHOOK_SECRET` /
`CRON_SECRET` (email delivery; `EMAIL_REDIRECT_TO` outside production — see
`.env.example`), `MARKETING_EMAIL_FROM` / `MARKETING_UNSUBSCRIBE_SECRET` (+ optional
`MARKETING_RESEND_API_KEY` / `MARKETING_RESEND_WEBHOOK_SECRET`) for admin marketing email, and optionally `GITHUB_FEEDBACK_REPO` / `GITHUB_TOKEN` /
`GITHUB_FEEDBACK_LABELS` for the feedback→GitHub mirror, plus
`NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` / `SURVEY_IP_SALT` for
the survey bot/fraud screen (unset in dev, the screen is skipped with a warning;
unset in production it refuses submissions outright — see `src/lib/survey-abuse.ts`).

`GOOGLE_MAPS_API_KEY` (server-only) turns on the Google Places venue search used
for in-app check-in; unset, the venue picker takes coordinates by hand — see
`docs/google-places-setup.md`.

`GOOGLE_SIGNIN_ENABLED=true` turns on "Continue with Google" for every role (off =
no button anywhere); the Google Client ID/Secret live in Supabase, not here — see
`docs/google-signin-setup.md`.

`NEXT_PUBLIC_SITE_URL` must equal the origin real users browse — it builds the
attendance QR code and the links inside confirmation/password-reset emails, so a
preview origin here sends attendees and new sign-ups to a Vercel SSO wall (L5 in
`lessons.md`).

Seeded QA test accounts (dev project only) are documented in `docs/qa-creds.md`.

## Shipping

**The live site deploys from the `liveensynergy` remote's `main`, not `origin`.**
Pushing to `origin` updates nothing anyone can see.

```bash
git push liveensynergy HEAD:main
```

**Merge to `main` only from the `techteamliveensynergy-ui` GitHub account.** Vercel's
Hobby plan blocks a deployment whose commit comes from any other account ("Deployment
Blocked — the commit author did not have contributing access to the project"), and the
merge commit is authored by whoever clicks Merge (PR #110 was merged as `Ketankham` and
its production deployment risked being blocked). After merging, open Vercel → Deployments
→ Production: the newest one must say **Ready** for the merge commit. If it says Blocked,
*Redeploy* on that row won't help — land a new commit (a small PR) merged from the right
account; Vercel builds the whole of `main`, so the earlier changes ship with it.

Vercel deploys code; it does **not** run migrations. Those are applied by hand,
so a push can ship code querying columns production doesn't have yet — apply the
migration *before* pushing the code, and log it in `docs/database-migrations.md`
in the same commit. Read the pre-push checklist in `lessons.md` before any push
to `main`.

## Architecture

Live-En-Synergy is a sponsorship platform connecting Brands/Sponsors, Artists /
Event Organisers and Audience members. Next.js 15 App Router + React 19 +
TypeScript, Supabase (Postgres/Auth/RLS/Storage), Tailwind CSS v4.

### Roles are the organizing principle

Everything branches on `Role` (`brand | artist | event | audience | admin`,
defined in `src/lib/constants.ts`). Role drives which onboarding form renders,
the dashboard sidebar (`navForRole()` in `src/lib/dashboard-nav.ts`), which
role-specific table a profile joins to (`WORKSPACE_TABLE` in
`src/app/dashboard/layout.tsx`), RLS policies and server-action authorization.

Two things about the enum that the code does not make obvious:

- **`event` is legacy.** Artists and event organisers were merged (3 Aug
  standup) — they used the platform identically. `SIGNUP_ROLE_OPTIONS` offers
  three cards (brand / artist / audience); new organisers sign up as `artist`.
  `event`, `event_organisers` and the `onboarding/event/` form all still exist
  and must keep working for accounts created before the merge, and `event` gets
  nav identical to `artist`. Don't remove it; don't add new user-facing paths to it.
- **`admin` is assigned manually**, never chosen at sign-up.

### Supabase client pattern (3 entry points, plus a service-role helper)

- `src/lib/supabase/client.ts` — browser client, for Client Components.
- `src/lib/supabase/server.ts` — server client for Server Components/Route Handlers/Server Actions; reads/writes cookies via `next/headers`.
- `src/lib/supabase/service.ts` — service-role client (`null` when the key is unset) for machine callers with no user: the outbox drain, `/api/cron/*`, `/api/webhooks/*`, the signed-link unsubscribe route `/api/marketing/unsubscribe/*` (+ `/u/[token]`) and the marketing worker (which the admin "Send now" action also kicks via `after()`, after its own admin check) — plus `src/lib/payment-credentials.ts`, the one place a Stripe key is read back out of Supabase Vault (`payment_secret_key()` is service-role-only). Bypasses RLS; never import it from a page or ordinary server action.
- `src/lib/supabase/middleware.ts` (`updateSession`) — wired into `src/middleware.ts`, whose matcher **excludes `/api/*`**: cron and webhook routes authenticate themselves and must never be redirected to sign-in. Refreshes the session, redirects unauthenticated users away from `/dashboard` and `/onboarding` (and signed-in users away from `/auth/sign-in|sign-up`), throttles a `touch_last_seen` write to once per 5 minutes via a cookie, and is the **single gate for account blocking**: an `is_active = false` profile is signed out and sent to `/auth/blocked` from wherever it is in the app. An automatic no-show suspension (`suspended_until` in the past) lifts itself here; a manual admin block does not. Admin blocks and suspensions are also mirrored into Supabase Auth's ban (`syncAuthBan()`, `src/lib/account-hold.ts`) so Supabase refuses sign-in (password and Google) and stops refreshing the session; sign-in, Forgot password and the survey's emailed link all answer an on-hold account with `holdMessage()` ("on hold until …"), and `/auth/blocked?until=` shows the date.

`src/lib/profile.ts` layers on top of the server client:
- `requireProfile()` — auth user + `profiles` row, redirecting to sign-in if unauthenticated. The user comes from `sessionUser()` (`src/lib/supabase/auth-user.ts`): `getClaims()` verifies the session token locally instead of an Auth-server round trip (QA 9 Nov, slow sign-in), falling back to `getUser()`; it fills id/email/phone/metadata only — code needing `identities` (Google sign-in) calls `getUser()` itself. The middleware uses the same helper and stamps `touch_last_seen` via `waitUntil`. Memoised per request with React `cache()` (the dashboard layout and the page both call it — QA 6 Nov, slow sign-in), so call it freely; it is per request only, never shared across users. The `profiles` row is created by the `handle_new_user` Postgres trigger, not application code — which is also how sign-up-time terms acceptance travels in (via `auth.users.raw_user_meta_data`).
- `requireRole(allowed)` — as above, plus redirects to `/dashboard` if the role isn't allowed.

`src/app/dashboard/layout.tsx` additionally redirects to `/onboarding` if there's no profile or `onboarding_completed` is false.

**Brand onboarding** (29 Dec 2026): small welcome cards open once on the Overview and step down
the sidebar, each beside the item it describes (`GuideDialog` finds it by `data-nav-href`, so a
card's `href` must match `dashboard-nav.ts`; on phones it opens the drawer) (replay from
Overview or Settings) and dismissible page hints sit on Campaign requests, Campaigns live, a
campaign, Partnered events and Repository. All wording is in `src/lib/brand-guide.ts` — keep it
true when those screens change. What was seen is in auth `user_metadata.brand_guide` (no
migration; the guide actions refresh the session so the claims carry it).

### Server actions convention

Each dashboard domain has its own `actions.ts` (16 of them, e.g.
`src/app/dashboard/campaigns/actions.ts`, `.../sponsored/actions.ts`,
`src/app/attend/[token]/actions.ts`) following the same shape:

1. A private `requireX()` helper that calls `createClient()`, checks auth, and fetches the caller's owned row (e.g. `requireBrand()` looks up the `brands` row for `user.id`, redirecting to onboarding if missing).
2. Actions accept `(prevState, formData)` and return `{ error?: string; message?: string }`, matching React's `useActionState` and shared `*State` interfaces (e.g. `CampaignState`, `AuthState`).
3. Mutations are always additionally scoped by owner id in the query itself (e.g. `.eq("brand_id", brandId)`) — RLS is the backstop, not the only check.
4. On success: `revalidatePath(...)` then `redirect(...)`. **An action that redirects back to a route it just mutated must revalidate that route** or Next's router cache re-serves the stale payload and the screen appears not to have changed (L6 — this cost a live bug).

Auth actions (`src/app/auth/actions.ts`) follow the same `(prevState, formData) -> AuthState` shape.

**Google sign-in** (`signInWithGoogle` → Supabase → `/auth/callback?provider=google`):
`finishGoogleSignIn()` (`src/lib/google-signin.ts`) refuses an unverified Google address,
hardens a Google sign-in that links to an account whose address *we* never verified
(marks it verified, rotates the password, signs out other sessions — Admin-API accounts
look "confirmed" to Supabase, so linking would otherwise let a squatter keep a password),
and sends a brand-new Google account to `/auth/complete` for role + Terms (+ mobile for
audience). `needsGoogleCompletion()` (keyed on `app_metadata.provider === 'google'` so
seeded accounts are never caught) guards `/dashboard`, `/onboarding` and the survey.

Verification links can carry `next` (`sendVerificationEmail(..., next)` →
`/auth/verify-email?token=…&next=/survey/<id>`): a survey respondent opens the link on any
device and lands back on their survey, signed in.

### Logic that lives in Postgres, not TypeScript

Some operations are `security definer` RPCs because RLS would otherwise make the
caller read or write zero rows, or because they need to be atomic. Call sites
use `supabase.rpc(...)`; changing the behaviour means a new migration, not a
code edit.

| RPC | Why it isn't application code |
|---|---|
| `agree_to_sponsorship()` | Accepting a sponsorship takes a row lock and re-checks conflicts inside the transaction. Doing it in app code with a read-then-write let two people confirm sibling proposals against one campaign budget. Two partial unique indexes back it up (one settled sponsorship per campaign, one per listing). Returns the withdrawn siblings' references so the caller can notify their owners — which it can't look up itself under RLS. |
| `enqueue_notification()` | Writes the in-app row and the `email_outbox` row together. |
| `mark_invoice_paid()`, `waive_campaign_payment()` | The only two ways an `awaiting_payment` campaign reaches artists. Admin-only (checked inside), atomic: marking a package invoice paid opens its campaign in the same transaction; a waiver needs a written reason and is recorded on the campaign. The app never sets a campaign's status out of `awaiting_payment` itself (`setCampaignStatus` refuses; it can only close one). Backed by a `sponsored_events` insert trigger that refuses a sponsorship against an unpaid campaign, and by `campaigns` being admin-update-only under RLS (a brand could otherwise write its own `status`). |
| `save_payment_secret_key()`, `save_payment_webhook_secret()`, `record_payment_verification()`, `set_payment_mode()`, `payment_credentials_status()`, `payment_settings_status()`, `payment_secret_key()` | Stripe credentials (0050, 0052). Keys are stored in **Supabase Vault** (encrypted by Supabase; nothing to configure); `payment_credentials` holds only the Vault id plus masked/verification facts, with no RLS policies and no grants. Admins write through the admin-checked save functions (each records its `payment_settings_audit` row in the same transaction) and read only masks; `set_payment_mode` refuses Live without a verified live key. Plaintext comes back only through `payment_secret_key()`, executable by the service role alone. |
| `stripe_mark_invoice_paid()`, `stripe_mark_invoice_voided()`, `payment_active_mode()` | Stripe invoicing (0053). Called by `/api/webhooks/stripe/[mode]` with the service client — there is no admin session — after it has verified the signature and re-fetched the invoice from Stripe. `stripe_mark_invoice_paid` is `mark_invoice_paid()`'s atomic "paid + campaign opened" step, idempotent per Stripe invoice, and can record a payment without opening the campaign (a TEST payment while the platform is LIVE). Service-role only. |
| `admin_change_campaign_status()` | Campaign Complete / Close / Reopen (0066). Admin-only, row-locked: records the move in `campaign_status_events` (reason + note, admin-read only), withdraws unagreed proposals, cancels an unpaid campaign's invoices on close, and reopens to the status it was closed from so the payment gate can't be skipped. `setCampaignStatus` is gone — this is the only way a campaign's status changes by hand. The badge brands and admins see is a derived *stage* (`src/lib/campaign-stage.ts`), not the stored status. |
| `admin_campaigns()`, `sponsored_events_net_budget` (trigger) | Campaign package margin (0085, 0086). `campaigns.package_platform_margin_gbp` is not selectable by anon/authenticated (column grants), so `select("*")` on `campaigns` fails outside this RPC: brand pages select `CAMPAIGN_COLUMNS` (`src/lib/campaign-columns.ts`), admin screens and invoice drafting read through `admin_campaigns()` (admin or service role). A sponsored event's `remaining_budget_gbp` is set from the margin by the insert trigger, never by the client. A new `campaigns` column needs a column grant in its migration and an entry in `CAMPAIGN_COLUMNS`. |
| `recall_message()` | Unsending a chat message (0089). Nobody has an UPDATE policy on `messages`, so the sender's recall (own message, unread, under 15 minutes) runs here: it clears the row, moves the original to admin-only `message_recalls` and logs to `admin_audit_log`. The window is also `MESSAGE_RECALL_WINDOW_MS` in `constants.ts` for the UI — keep them in step. |
| `rate_limit_hit()` | Generic per-user throttle (0050), keyed on the caller's own `auth.uid()` so calling it directly can only throttle yourself. Used by the payment-settings and invoice-resend actions. |
| `approve_campaign_order_form()`, `request_campaign_order_form_changes()` | Campaign Order Form (0054). The brand has no UPDATE policy on `campaign_order_forms` (it would let them rewrite the commercial terms they approve), so its two actions run here: ownership-checked, only from `sent`, touching workflow columns only. Approval then sends the invoice from the app with the service-role client (`deliverInvoice()` in `src/lib/invoice-delivery.ts`, shared with the admin Send button). |
| `record_invoice_refund()` | Partial/full refunds (0055). Admin-only, locks the invoice, refuses more than what's left, writes the `invoice_refunds` row and `invoices.refunded_gbp` together — called only after Stripe accepted the credit note. |
| `survey_capacity()`, `survey_response_limit()` | Survey response cap (0056; no buffer since 0122): the expected participants, falling back to the order form's approx. participants. Counts are hidden from respondents by RLS, so pages ask these for "is it full?". The cap itself is enforced by a `BEFORE INSERT` trigger on `survey_responses` raising `SURVEY_CLOSED`. |
| `invoice_contact_details()`, `save_invoice_contact_details()` | WhatsApp + bank-transfer details on invoices (0055), stored on the `payment_settings` row that otherwise has no policies. |
| `rebuild_survey_stats()`, `survey_export_rows()`, `survey_text_answers()` | Survey results (0059). The results page reads running counters (`survey_template_stats` / `survey_question_stats` / `survey_daily_stats`) that triggers on `survey_responses` and `survey_answers` keep current — never aggregate answers in TypeScript. `survey_export_rows()` is the only export path and strips identity at the database (no name/email/phone/DOB, no hidden-field answers, salted `PER-` pseudonym); its Age band / Gender / Country / Income band columns come from the builder's **Demographics** preset questions (`config.demographic`, 0130) — never from the profile, which doesn't collect them; the admin download (not the report's file) also marks each response "Over the limit (extra)" / "Got a code" (0131, `survey_code_summary()` feeds the results-page tiles and Surveys-list chips); `rebuild_survey_stats()` is the admin safety net. Open text and "Other" text leave the export through `survey_mask_pii()` (0094, #54) — contact details are replaced, so a new export path must use it too. A new question type needs a branch in `survey_stats_apply_answer()` (a new migration) as well as in `src/lib/survey-results.ts`. |
| `campaign_party_surveys()`, `brand_survey_results()`, `log_admin_action()`, `compliance_overview()` | Live-campaign visibility + audit (0060). Brand and artist have no `survey_templates` / survey-stats read policy, so survey links and the brand's aggregated results come through these definer functions (results: totals only, nothing below 5 responses). Parties read issued codes through the `sponsored_event_party_codes` view — `reward_codes` itself is recipient + admin only, because which participant holds which code is admin-only. Every data export calls `log_admin_action()`; `admin_audit_log` has no write policies at all. |
| `confirm_attendance()`, `lift_expired_suspension()`, `campaign_belongs_to_brand()` | Security guards (0061). `profiles`, `participations` and `sponsored_events` carry BEFORE triggers (`*_guard`) that refuse direct client writes to columns that decide what an account may do — role/status, selection/check-in/rewards, budget/status/agreement — for anyone but an admin; they only bite when `current_user` is `authenticated`/`anon`, so definer functions and the service role pass through. Self check-in therefore goes through `confirm_attendance()` (token must match the event; open from **24 hours before the start to the end of the event day** in its zone since 0129 — the audience notes say so; no longer asks for `selected` since 0126) or `check_in_at_location()` (below), and the no-show suspension lift through `lift_expired_suspension()`. **A new user-facing write to one of those columns needs a definer RPC, not a direct update** — the trigger will refuse it. |
| `detect_closed_surveys()`, `claim_survey_report_job()`, `request_survey_report()`, `survey_close_reason_now()` (0127) | **Automatic survey reports, one format.** When a survey closes (pre-event: the event day ended; post-event: the campaign completed/closed; either: archived, campaign ended, event cancelled) a `survey_report_jobs` row is queued; the worker (`src/lib/survey-reports/worker.ts`, `/api/cron/survey-reports` every 15 min + `after()` kicks via `kickSurveyReports()`) builds `responses.csv` (the shared anonymised export, `src/lib/survey-export.ts`, passed only) and `context.json`, computes measurement/before-after in code, asks the AI for the fixed Campaign Performance Report sections (`src/lib/analysis/campaign-report.ts`, `src/lib/survey-reports/narrative.ts`) and saves a **draft** `analysis_reports` row (+ `analysis_report_inputs`) for admins to review and publish (0115). Held responses: waits ≤ 48 h. Under 5 passed: figures only. Brand copy masks demographic groups under 5 (`suppressSmallGroups`). `survey_export_rows()` accepts the service role for this. `docs/survey-auto-reports.md`. |
| `check_in_at_location()`, `artist_check_in_participant()`, `purge_checkin_locations()`, `sponsored_events_venue` / `participations_checkin_fields` (triggers) (0126) | **In-app check-in at the venue.** The attendee taps Check in on My events (`CheckInButton`); the phone's location goes to `check_in_at_location()`, which checks the window (24 h before the start to the end of the event day, 0129), that the venue is pinned (`sponsored_events.venue_lat/lng`, copied from the listing, admin-correctable), the reading's precision (≤ 1000 m, `CHECKIN_MAX_ACCURACY_M`) and the distance (within `checkin_radius_m`, default 0.3 miles since 0129; `checkInWindow()` in `src/lib/venue.ts` mirrors the window for the screens). Every attempt goes to admin-only `checkin_attempts` (rounded location, cleared after 90 days by the daily cron; 20 tries an hour). The participation keeps only `checkin_method` (location/qr/artist/admin) and the distance — parties can read participations, so never put coordinates there. The QR (`confirm_attendance()`) is the fallback and needs no location. Venues are picked with Google Places from the server (`src/lib/places.ts`, `GOOGLE_MAPS_API_KEY`, `docs/google-places-setup.md`); venue/radius are admin-only on a sponsorship. |
| `issue_email_verification()`, `verify_email_token()`, `email_verification_pending()`, `signup_gate()` | Email verification (0074). Every non-admin account is usable at once but locked behind the dashboard overlay until it opens the one-time link in our welcome email (`sendVerificationEmail()` in `src/lib/email-verification.ts` → `/auth/verify-email`). Only the token's sha-256 is stored; `verify_email_token` is anon-callable because the link is often opened signed out — the route then signs them in via an Admin-API magic link. `profiles.email_verified` is generated from `email_verified_at`. Sign-up uses the Admin API (no Supabase email), so `signup_gate` is the per-IP throttle. |
| `sponsorship.brand_agreed` / `admin.brand_agreed`, `offer.proposal_received` + `{{next_step}}` (0124) | Agreement notifications say what happens next. The brand agreeing tells the artist (not while the campaign is unpaid — they can't see it, 0118; the payment trigger `campaign_paid_reveal_suggestions()` tells them then) and always the admins; every `offer.proposal_received` sender must pass `next_step` (copy in `src/lib/agreement-copy.ts`; the artist can only confirm once the fulfilment form is ready). |
| `account.password_reset` / `account.sign_in_link` emails (0117, 0122) | **No Supabase-sent emails.** "Forgot password" (`sendPasswordResetEmail()`), the survey's "email me a sign-in link" and the legacy "resend confirmation" all go through `src/lib/password-reset.ts`: the Admin API mints a one-time link (nothing sent by Supabase), our branded email carries it (`notify()`), `/auth/callback?token_hash=&type=` signs the person in and lands on `next` (`/auth/reset-password`, where they set a new password and go to the dashboard, or back to the survey). If our email can't go out (no service key, template missing) the caller says so — it never falls back to Supabase's. A reset started from a survey's "Forgot password?" carries `?next=/survey/<id>` through to `/auth/reset-password` and returns there (`SURVEY_RETURN_RE`). Admins can send the same link from the admin user page (`sendUserPasswordReset`, `account.password_reset_admin`, 0135), and suspend an account until a date (`suspendUser`, `account.suspended`). Sign-up's `supabase.auth.signUp()` fallback (Supabase's own email) runs only on a local checkout without the service key — on Vercel it refuses. |
| `auto_issue_reward_code()` (+ triggers), `notify_from_db()` | Discount codes release automatically when a campaign survey response becomes `pass` (0075) — from scoring or an admin's approval; also on registration and on the artist confirming codes. Runs as triggers because the participant can't write `reward_codes`. `notify_from_db()` is `notify()` for SQL callers: renders the same templates into `enqueue_notification()`. |
| `public_event_page()`, `public_live_events()`, `sponsored_event_is_public()` | The public event page `/events/[id]` (0095, #48). `sponsored_events` is signed-in only, so the signed-out page reads one jsonb of chosen fields through a definer function that returns null unless the event is confirmed and its campaign is paid and live. The team's extra copy lives in admin-only `sponsored_event_pages`. A new field on the page needs adding to the function, not just the table. |
| `submit_public_survey_response()` (0109 guard) | A survey response belongs to an account: the RPC (granted to `anon` since 0037) returns `invalid` when `auth.uid()` is null, matching the page, which makes a signed-out visitor create an account / sign in (email, emailed link or Google) before question 1. There is no "continue without an account". |
| `my_survey_response()` (0111) | "Have I answered this survey, and did it pass?" for the caller only. A response saved from the survey link has `respondent_profile_id` but no `participation_id`, and the only respondent read policy on `survey_responses` goes through `participation_id` — so the page could not see it. The survey page uses this to show `CompletedSurveyCard` (thank-you + discount code, from `rewardOutcomeFor()` in `src/lib/survey-reward-lookup.ts`) instead of the intro. 0111 also re-declares `sponsored_event_survey_completions` to count survey-link responses (the "Surveys completed" tiles). |
| `request_event_cancellation()`, `admin_decline_cancellation_request()`, `admin_cancel_sponsored_event()` (0114) | Only the team cancels a partnership. Parties have one **Request a change** form (29 Dec 2026; no time limit before the event) that covers "can't go ahead" too; `request_event_cancellation()` is no longer called by the app and only its old rows are shown. The admin cancel is row-locked and does everything at once: `withdrawn` + `cancelled_at`, requests closed, brand/artist/registered/waitlisted notified, audit row, paid invoices returned for a manual refund. `reward_codes_block_cancelled` stops codes; `event_listings_deal_guard` stops a listing in (or with) a partnership being deleted/unpublished — archive (`archived_at`) instead. Show "Cancelled" via `sponsorshipStatus()` (`src/lib/event-safety.ts`). |
| `join_event_waitlist()`, `leave_event_waitlist()`, `event_capacity()`, `promote_event_waitlist()` (0114) | Optional `registration_cap` per sponsored event (admin-set). The insert guard raises `EVENT_FULL`; the next 10% (`event_waitlist_size()`, mirrored by `waitlistSize()`) wait in `event_waitlist`, can still answer the survey, and are promoted automatically when a place frees up (withdrawal, rejection, raised cap) — the registration trigger then issues their code. |
| `survey_closed_reason()` (0114) | Why the caller can't answer a survey: `campaign_ended`, `event_cancelled`, `event_passed` (pre-event), `deadline_passed` / `full` (not yet registered). The insert gate raises `SURVEY_ENDED:<reason>` for the same; a post-event survey runs until the campaign is completed/closed. |
| `reward_outage_check()` (0114) | "Codes ran out": triggers on codes/pool/tiers open a `reward_code_outages` row once and tell admins + the artist; adding codes closes it; the `code-deadlines` cron tells the brand after 48 h. |
| `admin_resolve_change_request()` (0115) | Approve/Decline a party's change request: admin-only, from pending only, notifies the requester with the decision and reply, audited. The app shows the result inline (`ChangeRequestDecision`). |
| `admin_share_analysis_report()`, `brand_analysis_reports()`, `brand_analysis_report()` (0115) | An admin publishes a reviewed AI report (≥5 responses, linked campaign) to the campaign's brand. Brands never read `analysis_reports` directly — only through these, which return title/narrative/figures. The brand pages live at `/dashboard/campaigns/live/[id]/reports/[reportId]` (+ `/docx`), rendered by the shared `ReportArticle`. |
| `can_read_brand_files()` (0115) | Brand "My files" in the Repository (`brand_files`, private storage `{brand}/brand-files/`). Owner manages; admins see all; artists in a partnership with the brand see (and can sign) `partners` files. |
| `marketing_unsubscribe()`, `marketing_eligible()`, `marketing_start_campaign()`, `marketing_claim_batch()`, `marketing_complete_batch()`, `marketing_fail_batch()`, `marketing_apply_event()`, `marketing_check_health()`, `marketing_audience_count()` | Marketing email (0116, admin **Marketing** tab, `docs/marketing-email-setup.md`). Who may be emailed for a brand is `brand_subscriptions`, kept in step with the participation "Partner newsletter & promotions" tick by a trigger; unsubscribing un-ticks the brand's events and logs consent (source via the `les.consent_source` setting). `marketing_suppressions` is **marketing-only** — never add a marketing block to `email_suppressions`, which stops account email. Everything but the audience count is service-role only: admins schedule by setting `status`/`scheduled_at`, and `/api/cron/marketing-send` (`runMarketingWorker()` in `src/lib/marketing/send.ts`) starts, claims batches (same batch key = Resend Idempotency-Key on resume) and records results. A campaign's content can't change once sending starts (`MARKETING_LOCKED`). Complaints > 0.1% or bounces > 2% pause the campaign and the brand. |
| `sponsored_event_campaign_unpaid()`, `campaigns_paid_reveal_suggestions`, `sponsored_events_artist_waits_for_payment` (0118) | **Events are suggested before payment**: the team may create a `sponsored_events` row for an `awaiting_payment` campaign; the brand sees it and can agree; the artist neither sees it (the `sponsored_events` party policy and `is_sponsored_event_party()` exclude their side while the campaign is unpaid) nor can agree to it. Paying or waiving (`awaiting_payment → in_progress`) marks the listing `matched` and notifies the artist (`offer.proposal_received`), then the usual flow runs. A new policy or helper that gives artists access to a partnership must keep honouring `sponsored_event_campaign_unpaid()`. |
| `set_partner_marketing_all()`, `participations_inherit_partner_marketing` (0119) | The partner newsletter & promotions tick is **one choice for all brands** (`audience_members.partner_marketing_all`). The RPC sets it and ticks/unticks every event of the caller, so `brand_subscriptions` and `consent_records` keep their per-event/per-brand shape (their triggers do the work — don't call it with `les.consent_source` set: `marketing_sync_subscription()` reads that as "an unsubscribe already ran"). New registrations inherit it unless the brand was explicitly unsubscribed; `marketing_unsubscribe(scope all)` clears it. The tick shows on My events only while off; turning it off lives in the profile. |
| `log_campaign_activity()` + the `campaign_activity_*` triggers (0134) | **Campaign activity log**: every campaign milestone (order form, invoice/payment incl. Stripe payment intent/charge ids, each suggested event's suggest/agree/confirm/withdraw/cancel, codes confirmed, fulfilment form, surveys, status changes) is written to append-only, admin-read-only `campaign_activity` by triggers, with the actor's name/email/role frozen. Nothing in the app writes it — a new milestone means a new trigger branch in a migration. Read by `src/lib/campaign-activity.ts` for the admin campaign page's **Activity log** and its CSV. |
| `brand_survey_data_status()`, `brand_survey_questions()`, `brand_survey_export_rows()`, `log_brand_survey_download()`, `survey_export_rows_core()` (0138) | **Brand access to its own survey data**: results per question + anonymised CSV/summary (`/dashboard/survey-results/[id]` + `/export`, `src/lib/brand-survey-data.ts`) open only once the survey closes (`survey_close_reason_now()`) or an admin shares it early (`survey_templates.brand_shared_at`, admin results page "Brand access"), from 5 passed responses. The brand file has no Person ID, quality fields or attention-check/hidden answers. `survey_export_rows_core()` has no grants — every export goes through a checked wrapper; a new export path needs its own wrapper, never a grant on the core. `brand.survey_data_ready` is sent once (`brand_notified_at`, `src/lib/brand-survey-notify.ts`). |
| `sponsored_events_hold_siblings` / `_release_holds` / `_hold_guard` (triggers) + `agree_to_sponsorship()` (0144) | **One event per campaign.** The brand accepts or declines proposed events on the dashboard (`ProposedEventsPanel`, grouped by campaign, every link in a new tab). Accepting one puts the campaign's other open proposals **on hold** (`brand_held_at`, hidden from the brand, not rejected); they come back by themselves if the accepted one falls through (the release trigger), and are withdrawn when the deal confirms. A held proposal can't be accepted (`agree_to_sponsorship` returns `locked`). Don't write `brand_held_at` from the app — the guard refuses it. |
| `sponsored_events_one_per_brand` (trigger, 0149) | **An event is put to a brand once**, whichever of the brand's campaigns it was suggested under: the insert is refused (`EVENT_ALREADY_SUGGESTED`) while an earlier suggestion of that listing to that brand still stands (open, on hold, agreed, confirmed, completed) or was declined by the brand; one the team withdrew or cancelled frees it again. `suggestionStands()` / `suggestionErrorMessage()` in `src/lib/event-safety.ts` are the app's copy of the rule (admin Campaigns list, `matchCampaign`) — keep them in step. |
| `log_survey_failure()`, `resolve_survey_failure()`, `claim_analysis_report_retry()`, `retry_report_now()` (0146) | **Failure log + automatic retry.** A survey submission or AI report that fails is written to admin-only `survey_failures` (shown on Reports → AI analysis, `FailureLog`) and retried when the service is back: reports by the survey-reports worker, submissions by the respondent's browser (`useSubmitRetry`). A survey is also **closed to new respondents** once its limit is reached or its codes are out (`closedToNewRespondents()`, FB-49); someone already part-way can still submit. "Started" means past the welcome screen: Start asks `surveyAvailability()` again, because that screen can sit open for hours. Question numbers shown to people come from `questionNumbers()` — a rating group is one question (12a, 12b). |
| `brand_analysis_report_surveys()` (0150) | Which survey each published report came from, so `reportsBySurvey()` (`src/lib/brand-reports.ts`) can put it inside that survey's card (Reporting & analysis and the campaign page). |
| `brand_decline_proposal()` (0139) | A brand declines an event the team proposed (`DeclineProposal`, `declineProposal()` in `src/app/dashboard/sponsored/actions.ts`): the brand can't write `sponsored_events.status` (0061 guard), so this definer function withdraws its own `in_progress` proposal with a required reason (`brand_declined_at` / `brand_decline_reason`, shown to admins on the campaign page) and frees the listing. A confirmed partnership is never declined — it's cancelled through the team (`request_event_cancellation()`, 0114). |
| `phone_in_use()` | Answers "is this number taken?" without revealing whose. Scoped to `audience_members` only (0023) — one person, one audience account; artists and brands may reuse a number. |
| `admin_auth_activity()` | Hands admins the `auth.users.last_sign_in_at` mapping RLS hides. |
| `submit_survey_response()` | Validates every answer against its question's own options/config, then writes the response + all its answers in one call — Supabase-js can't wrap that in a client transaction. No respondent insert policy exists on `survey_responses`/`survey_answers` at all, since a `with check` can't restrict which columns an inserting client sets (it would let the raw SDK write a fabricated `quality_status`). |
| `survey_submission_gate()` | Counts and records a submission attempt in one call; a respondent-insert policy on `survey_submission_attempts` would let a client dilute its own rate-limit window by writing rows directly. |
| `score_survey_response()` | Reads `survey_questions.config.expected_answer` (attention checks) and other respondents' hidden-field answers (duplicate detection) — both stripped from what a respondent's own session can see — then writes `quality_score`/`quality_status`/`signal_breakdown` in one call. Respondents have no UPDATE grant on `survey_responses` at all. |
| `record_survey_consent()` + the `*_consent_records` triggers | The consent log (0080, `consent_records`) is written only in Postgres, at the moment each consent lands on `profiles` / `participations` / `survey_responses` / `campaign_order_forms`, so no capture path can forget it. Nobody holds an insert/update/delete grant and a trigger refuses edits and deletes outright — the log is evidence. The RPC is the one app-side entry: the signed-in survey's Terms tick, which is stored nowhere else. Shown read-only on the admin user page. |
| `survey_access_reason()` | Why a survey is locked for the caller (0098, QA #20): the template row is hidden by RLS from anyone not yet eligible, so the page can't work it out. Reports on the caller's own registration only, and gives one answer for "no such survey" and "not registered". |
| `survey_participation_for()`, `is_admin()`, `is_sponsored_event_party()`, `is_my_event_participant()`, `is_my_conversation_peer()` | Policy helpers. `security definer` so a policy on a table doesn't recurse through that table's own RLS. |

### Notifications

`notify()` / `notifyAdmins()` in `src/lib/notifications.ts` are the single entry
point, used from ~14 call sites. Two rules:

1. **It never throws.** A notification failing must not fail the sponsorship,
   registration or sign-up that triggered it — errors are logged and swallowed.
2. **Email goes through `email_outbox`, then Resend.** `notify()` queues the
   row, then `after()` runs `drainOutbox()` (`src/lib/email/drain.ts`) so mail
   leaves within seconds; `/api/cron/drain-outbox` (Bearer `CRON_SECRET`,
   scheduled every 5 min by Supabase `pg_cron` — Vercel Hobby has no sub-daily
   cron) retries failures with backoff (5 attempts). Rows are claimed with
   `claim_outbox_batch()` (`skip locked`) and the row id is the Resend
   Idempotency-Key, so a retry can't double-send. Bounces/complaints arrive at
   `/api/webhooks/resend` (Svix-verified) and land in `email_suppressions`.
   **Outside production nothing reaches real addresses**: mail goes to
   `EMAIL_REDIRECT_TO` or isn't sent at all. A no-user caller (webhook/cron)
   passes `{ client: createServiceClient() }` as `notify()`'s second argument.
   The outbox also doubles as the audit log admins preview. Setup:
   `docs/email-setup.md`.

**Every notification should take the person straight to what they need to do.** Pass
`link` (a same-site path with the id/anchor, e.g. `/dashboard/sponsored/<id>#discount-codes`);
`notify()` runs it through `safeAppPath()` and stores it for **both** channels. In the app every
row opens its page via `/dashboard/notifications/[id]` (marks it read, then redirects; rows
with no link go to their family's page, `fallbackLinkFor()`). In email (`email_outbox.link`,
0112) the link becomes an action button **only where an admin has switched it on** for that
notification (`notification_settings.email_button`, 0113 — on by default only for events that
ask the recipient to act), with the admin's text or `actionLabelFor()`'s
(`src/lib/notification-links.ts`; add a pattern there for a new destination). `{{link}}` in any
email template is filled at send time (`drain.ts`) with the page's address. SQL callers pass the same path as `notify_from_db()`'s 4th argument. A response
that lands in `review` notifies the admins (link to that response) and the respondent (0112).

Behaviour is data, not code: `notification_events` (catalogue, keyed by a stable
string), `notification_settings` (per-event in-app/email toggles + CC/BCC) and
`notification_templates` (`{{token}}` bodies, editable by admins at
`/dashboard/admin/notifications`) are all rows. `notify()` **no-ops silently on an
unseeded event key**, so a new notification needs a migration inserting all three
rows. Unresolved tokens render literally as `{{reference}}`, so every token a
template uses needs a guaranteed fallback at the call site.

### Storage

Two buckets (migration 0009), wrapped by `src/lib/storage.ts`:

- `media` — public read via CDN; profile/banner images, event and campaign artwork. `uploadImage()` returns a permanent public URL.
- `private-uploads` — no public read; chat attachments, feedback screenshots, ticket proofs. `uploadPrivateFile()` returns a *path*, and `signedUrlFor()` signs it per render.

Every object is keyed `{profileId}/{purpose}/{uuid}.{ext}` — the storage policies
match on that first folder segment, so a user can only write inside their own
namespace. Size/type limits live in `src/lib/upload-limits.ts`. Both upload
helpers return `{}` for an empty file input, so callers treat "left blank" as
"don't change anything".

### Data model & RLS

Tables: `profiles`, `brands`, `artists`, `event_organisers`, `audience_members`,
`plans`, `campaigns` (brand-authored sponsorship proposals), `event_listings`
(artist/organiser-owned, sponsorable events), `sponsored_events` (confirmed
brand↔artist/listing deal), `participations` (audience sign-ups: `registered →
ticket_uploaded → attendance_verified → reward_released`, plus `rejected`),
`campaign_interests`, `conversations`/`messages` (+ attachments),
`sponsored_event_assets`, `notification_events`/`_settings`/`_templates`,
`email_outbox`, `feedback_reports`, `contact_messages`.

RLS is on every table: owner-only read/write via `profile_id = auth.uid()`,
`is_admin()` grants admins full access, plus deliberately wider reads —
`event_listings` with `status = 'available'` is publicly readable,
`sponsored_events` with `status in ('confirmed','completed')` is readable by any
signed-in user (audience discovery), `contact_messages` allows public insert.
Public profile pages read through `public_*_profiles` **views** with explicit
column lists — adding a profile column that should be public means re-declaring
the view too (that's what 0016 was). Same technique elsewhere a policy would
leak a column RLS can't hide: `survey_form_questions` (0033) strips
`config.expected_answer` from the sanitised participant read;
`sponsored_event_survey_completions` (0036) lets a brand/artist see a
survey-completion count without a `survey_responses` read policy that would
also hand them `quality_score`.

Campaign `status` is `awaiting_payment` (a new admin-created campaign: hidden from
artists, can't be matched) → `in_progress` (open) → `closed`/`completed`. Existing
campaigns predate the gate and are simply `in_progress`.

`campaigns`, `event_listings`, `sponsored_events` and `feedback_reports` each
carry a human-facing sequential `reference` (`CMP-00001`, `EVT-`, `SPE-`,
`FB-`). References are **display-only** — every link and foreign key uses the
uuid.

TypeScript shapes in `src/lib/types.ts` mirror this schema by hand (no generated
types checked in); run `supabase gen types typescript` if the CLI is linked and
types drift.

`docs/database-migrations.md` logs what every numbered migration does and why —
read it before writing a new one. Migrations should be **additive** (new
nullable-or-defaulted columns, new tables/indexes) so a live database can always
pick up the latest file safely. Additive DDL is not the same as semantic safety:
if new code reads an *existing* column differently, the migration needs a
backfill `update` too (L4).

### Money

`src/lib/constants.ts`:

- `computePlatformFee(gross)` — the platform's take: greater of £315+VAT or 9%+VAT. The flat minimum dominates below £3,500, so small budgets are mostly fee. That's the model.
- `MIN_SPONSORSHIP_BUDGET_GBP` (£378) — below this the fee consumes the whole budget and `availableForSponsorship` goes negative, so campaigns are rejected at that floor.
- `netSponsorshipBudget(gross)` — gross minus fee inc. VAT. **This, not the gross figure, is what `sponsored_events.remaining_budget_gbp` starts at** and what every "remaining budget" / "people this can sponsor" number derives from.
- `roundMoney()` — use it for repeated arithmetic so pence don't drift.
- `INVOICE` / `buildInvoiceLines()` (`constants.ts`, `src/lib/billing.ts`) — what a campaign's package invoice charges. **The invoice is created only when the brand approves the Campaign Order Form** (`approveOrderForm()` → `draftCampaignInvoice()` + `applyOrderFormTermsToInvoice()` with the form's fee/VAT/payment date, then sent) — not when a request is converted (client, 8 Dec); until then the campaign's stage is "Awaiting Campaign Order Form" (`awaitingOrderForm()`, `src/lib/campaign-progress.ts`), then "Awaiting payment". The admin Draft invoice button remains as a manual override. `INVOICE.vatMode` is `on_top_of_package` (package price ex-VAT, 20% VAT added: Starter £2,500 → £3,000 payable) or `inside_platform_fee` (the older model: price is the total, VAT on the fee only). It is an unconfirmed accountant decision, so flip the one constant rather than editing line maths. All invoice arithmetic is integer pence. Lines are frozen into `invoices.lines`; a brand never sees a `draft` invoice (RLS, 0047).

### Event dates and times

Listings store a local calendar date, an optional local clock time, and the IANA
zone (0013) — wall-clock + zone, deliberately not a UTC instant, so "doors
19:30" stays 19:30 across a GMT/BST change. Always format through
`formatEventDateTime()` in `src/lib/event-time.ts`; it resolves the right
abbreviation for that specific date (July reads BST, December GMT).

Every other timestamp is shown in UK time (`src/lib/format.ts`) **except chat**,
which uses the reader's own zone (QA 8 Nov): `<ViewerTimeZoneCookie>` in the
dashboard layout writes the browser's zone to the `les_tz` cookie and
`viewerTimeZone()` (`src/lib/viewer-time-server.ts`) reads it, falling back to UK
time. The `format.ts` helpers take an optional zone for this; keep deadlines,
invoices and event times in UK/event time.

### Forms with named submit buttons

Never give a form control the name `id` when the form has submit buttons that
carry their own `name`/`value` (Approve/Decline, Save/Send): React reads
`form.id` to attach the clicked button's value, and a field called `id` shadows
it, so the button's value is silently dropped and the action sees nothing (L12 —
the Decline button that "did nothing"). Call the field `request_id`, `event_id`,
etc. Actions should return an error the screen shows, never a silent `return`.

### URLs in forms

Profile/listing web-address fields are plain text, not `<input type="url">` —
the native validation blocked whole forms when someone typed `example.com`.
`normaliseUrl()` / `normaliseUrlFields()` / `displayUrl()` in `src/lib/urls.ts`
add the scheme on the way in and strip it for display. Use them rather than
storing raw input.

### Styling

Tailwind v4 via `@theme` tokens in `src/app/globals.css` (single global
stylesheet, no CSS modules/CSS-in-JS). Brand tokens: `--color-brand` (CTA
orange), `--color-ink`/`--color-ink-soft`, `--color-mist` (cream background),
plus per-portal accent tints (`lavender`/`purple`, `olive`, `gold`, `sage`,
`mint`, `pink`). Reusable primitives are plain CSS classes, not React
components: `.btn`/`.btn-primary`/`.btn-ghost`/`.btn-dark`/`.btn-white`,
`.input`/`.textarea`/`.select`, `.card`, `.chip`, `.field-label`/`.field-hint`.

Those primitives are wrapped in `@layer components` — **keep them there.**
Unlayered CSS beats Tailwind's `@layer utilities` regardless of specificity, so
outside a layer `.select { width: 100% }` silently defeats every `w-[8rem]` /
`w-auto` on a call site. That shipped a phone field with nowhere to type (L3).

**The public site has its own theme** (#82, the Figma site design): dark ink,
lime, coral/teal accents, Big Shoulders poster headings. Everything inside
`.les-site` (the `(marketing)` layout and the home page) gets it: the
`--color-les-*` tokens plus `.les-site` re-pointing `--color-ink`/`-mist`/
`-brand` and darkening `.card`/`.chip`/`.btn*`/`.input`, so a public page
written with the shared tokens reads light-on-dark without changes. Don't use
`bg-white` or `border-black/…` on public pages — use the `les` panel/line
tokens. Site building blocks: `.les-poster`, `.les-eyebrow`,
`.les-wedge-down/up`, `.les-lift`, `<Marquee>`, `<FinalCta>`
(`src/components/site/`). Since the dark redesign (27 Nov, finished 9 Dec) the
signed-in and account pages use it too: the dashboard, onboarding
(`OnboardingShell`), the order form and its survey preview, the public survey
page, `/attend` and `/auth/blocked` wrap their root in `les-site les-dash
les-print-light` (auth sign-in/up use `AuthShell`, `les-site les-auth`). Survey
cards keep their own light, brand-styled look inside `.survey-scope` (buttons,
chips and fields restored there). `.les-print-light` resets the tokens to the
light palette **in print only**, so a printed order form or report comes out on
white — add it to any new dark page root that can be printed.

`docs/STYLE_GUIDE.md` describes a different, unrelated project's ("The Raising
Club") theme and file layout — none of it matches this repo. Treat
`src/app/globals.css` as the source of truth.

### Route structure

- `src/app/(marketing)/` — public pages (about, contact, events, terms, privacy, cookies, plus the Nov 2026 Figma pages: `brands`, `packages`, `artists`, `audience`, `how-it-works`), own layout. `/blog` + `/blog/[slug]` (0141) show the admin-written posts (Admin → Blog, `src/app/dashboard/admin/blog/`, Markdown rendered by `renderBlogMarkdown()` in `src/lib/blog.ts` with raw HTML escaped; article JSON-LD; `src/app/sitemap.ts` lists public pages + posts, `src/app/robots.ts` keeps signed-in routes out). `/faqs` is a `next.config.ts` redirect to the `/how-it-works` help centre, whose 114 FAQs live in `src/lib/help-centre.ts`. Package question limits / event scope are `PACKAGE_DETAILS` in `src/lib/site-packages.ts` (prices stay in `campaign_packages`). `/artists` is the partner landing page; public artist profiles stay at `/artists/[id]`. `/terms` is the Terms & Policies hub; each party's full Master Terms of Service is `/terms/brands|artists|audience`, generated from the client's .docx into `src/content/legal/*.ts` by `scripts/legal-docx-to-ts.py` (needs pandoc) — regenerate, don't hand-edit, and re-check the sign-up summaries in `src/lib/terms.ts` when they change. The client's **01 January 2027** update (Version 1.1: Master Terms ×3 + full Privacy Policy) is already generated as `src/content/legal/*-2027.ts` (`legal-docx-to-ts.py <party> <docx> 2027`; `privacy` is a party too) and **switches on by itself on that UK date** (`src/lib/legal-versions.ts`; the pages revalidate hourly, and `currentTermsVersion()` — not a constant — is what sign-up stamps). Until then `/terms/*` and `/privacy` show the 17 Oct 2026 text. The Technology Supplier Register and Data Retention Schedule (also Version 1.1, 01 Jan 2027) are published on the client's instruction (18 Dec 2026) at `/third-party` and `/data-retention` (`src/content/legal/third-party-2027.ts`, `data-retention-2027.ts`, converted by hand — no pandoc — with the register's internal "(To Confirm)" notes left out); they 404 until that date and the `/terms` hub links them from it.
- `src/app/auth/` — sign-in/up, password reset, `blocked`, email confirmation callback (`auth/callback/route.ts`), sign-out (`auth/sign-out/route.ts`).
- `src/app/onboarding/` — role router (`page.tsx`) + one form per role; the same form components are reused by the dashboard profile-edit page.
- `src/app/attend/[token]/` — public QR self-check-in. The artist displays the QR at the venue (one stable `sponsored_events.attendance_qr_token`); attendees scan it and confirm their own attendance. Reachable signed-out, which redirects to sign-in preserving `redirectTo`.
- `src/app/dashboard/` — shared shell (`layout.tsx`, `Sidebar`), one subfolder per domain (`campaigns`, `events`, `sponsored`, `discover`, `discover-campaigns`, `offers`, `participations`, `rewards`, `messages`, `notifications`, `feedback`, `resources`, `profile`, `settings`, `admin/*`). Not every domain folder is relevant to every role — nav visibility scopes it, `requireRole`/ownership-scoped queries/RLS enforce it.

Path alias: `@/*` → `./src/*`.

## Reference docs

- `README.md` — setup/getting-started, tech stack, project structure, key flows.
- `docs/PLATFORM.md` — full screens list, per-role user journeys, planned integrations (Stripe, KYC, transactional email, realtime chat), V1 status vs. roadmap.
- `lessons.md` — post-mortems of issues that reached the client, plus the **pre-push / post-deploy checklist. Read it before pushing to `main`.**
- `docs/database-migrations.md` — running log of every numbered migration; migrations are applied manually, not by the deploy.
- `docs/qa-creds.md` — seeded dev-only test accounts and how to add more.
- `docs/TEST-CASES.md`, `docs/standup-*-tracker.md`, `docs/standup-*-testing-log.md` — client review items and their status; the standup trackers are what recent commits are working through.
- `src/lib/data/artist-pending.ts` — the admin **Waiting on artists** tab
  (`/dashboard/admin/artist-pending`) and the overview tile read this one loader:
  per open sponsorship, what an *artist* owes (agreement, fulfilment-form consent,
  reward-code confirmation + deadline) and what is the *team's* (no code tiers, form
  not sent). Codes only issue once the artist confirms them (`auto_issue_reward_code`,
  0075), so this is where an admin sees why people have no code. Team-side prompts
  sit in the same list ("Waiting on us"): no code tiers, unique codes not generated,
  fulfilment form not sent, and **ready to open** (artist finished, nobody pressed
  "Open now" — the last manual step). Each item has a
  **Nudge artist** button (`nudgeArtist()`, 0110): re-checks the item is still pending, one
  reminder per event + item per 12 h, logged in `artist_nudges`, sent as the
  `sponsorship.artist_nudge` notification.
- `docs/payments-kyc-strategy.md`, `docs/email-branding-research.md` — design notes for work not yet built.
- `docs/new-model-implementation-plan.md` — phased plan for the pricing-tier,
  admin-only-campaign, survey, artist-payment-split and admin-mediated-
  messaging changes from `docs/New-model/`; read before touching campaigns,
  sponsored events, participations, or messaging.
- `docs/survey-form-builder-design.md` — schema and admin drag-and-drop
  builder design for the (not yet built) survey system; Phase 3 of the plan
  above.
- `docs/supabase-london-migration.md` — runbook (not yet run) for moving Supabase to
  London, with its scripts in `scripts/region-move/`.
- `docs/stripe-setup.md` — turning on Stripe invoicing (keys, webhook, payment
  methods) and testing the full pay loop in Test mode.
- `docs/payments-email-implementation-plan.md` — Stripe Invoicing (brand
  payments, admin-managed test/live credentials, webhooks), Resend email
  delivery, and the security/rate-limit design. Supersedes the "bank transfer
  only" money-in section of `docs/payments-kyc-strategy.md` pending client
  sign-off; read before touching invoices, campaigns' payment state or email.
- `docs/admin-portal-tracker.md` — every item in the client's Admin Portal
  brief (overview, users, campaigns, sidebar order, live campaign, compliance)
  with what was built and the decisions still open.
- `docs/survey-auto-reports.md` — the automatic Campaign Performance Report
  (0127): the one report format, its two inputs, when a survey counts as
  closed, the edge cases and the pg_cron schedule to set up.
- `docs/survey-results-analysis-plan.md` — next phase (not built): survey
  results page, CSV exports, pre/post comparison and the brand's anonymised
  Campaign Performance Report; who-sees-what, edge cases and open client
  decisions. Read before touching survey reporting or brand access to answers.
- `docs/survey-feedback-2026-10-13-plan.md` — the 13 Oct survey look-and-feel
  notes (what shipped with 0062, the shared `SurveyQuestionCard`/`SurveySlide`
  renderers) and the designs + open client questions for logic/branching,
  "Other — please specify" and multi-row rating. Read before touching survey
  rendering or adding a question type.
- `docs/campaign-feedback-2026-10-13-plan.md` — the brand-side campaign
  changes (Campaign requests vs Campaigns live, request page + thank-you,
  multi-category requests in 0063, the live-campaign next-step checklist in
  `src/lib/campaign-progress.ts`) and the client decisions still open.
- `docs/standup-2026-10-09-plan.md` — next phase from the 9 Oct standup: the
  participations/check-in security fixes, old cash-reward model clean-up across
  every portal, and the Insights module (async analysis runs, cross-tabs, AI
  summary). Read before touching participations, rewards or survey reporting.
