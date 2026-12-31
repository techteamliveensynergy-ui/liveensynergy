# Automatic survey reports — the Campaign Performance Report

When a survey closes, a **Campaign Performance Report** is generated
automatically and lands with the admins as a **draft to review**. Nothing
reaches the brand until an admin publishes it (the existing *Publish to
brand* button, 0115). Migration `0127_survey_auto_reports.sql`; code in
`src/lib/survey-reports/`.

## One format

The package brief's *Measurement* and *Insights*, always in this order
(`src/lib/analysis/campaign-report.ts`):

| # | Section | Filled by |
|---|---|---|
| 1 | Cover — brand, campaign, event + date, venue, survey, response window | code |
| 2 | Headline and summary | AI |
| 3 | **Measurement** — registered, completed surveys (vs the package target), completion rate, codes issued (no cost-per figures: client, 29 Dec); **participant journey** funnel + package-target bar | code |
| 3a | **When people responded** — passed responses per UK day | code |
| 3b | **Before and after the event** (post-event survey) — questions worded identically in the pre- and post-event surveys, as paired bars, each change tested (Real change / Within chance / Too few to test) | code |
| 4 | Audience profile — age band, gender, country (brand copy: groups under 5 show "<5") | AI + code charts |
| 5 | Brand impact — awareness, recognition, perception, consideration, purchase intent | AI |
| 6 | Event experience and attitudes | AI |
| 7 | Open-ended responses — themes and anonymous quotes | AI |
| 7b | **Net scores** (every rating question) and **Differences between groups** (up to 6 opinion questions split by a demographic) | code |
| 8 | Key findings, recommendations | AI |
| 9 | About the data — what was left out and why, sample size | code + AI |

A section the survey asked nothing about reads **"Not measured in this
survey."** The AI may only quote figures the code worked out and quotes from
the sampled written answers; charts can only point at computed figures.

### Question types are read from the survey, not guessed (Dec 2026)

The report's per-question figures come from `summariseCsv(csv, exportColumnHints(questions))`
(`src/lib/survey-export.ts`): a multi-select is always split into its options
(before, one where fewer than 1 in 5 ticked two options was read as single
choice, so "A", "A; B" and "B; A" were separate answers), a typed "Other: …"
folds into one "Other" bar with the typed text kept as samples, a ranking is
read as positions (how often first + average position), and a rating's "Not
applicable" stays out of its average. An uploaded file (playground) has no
types, so the same shapes are detected from the answers. Reports made before
this keep their old figures until "Generate report now" is pressed.

### No live operational figures in the generated text (Dec 2026)

Codes are redeemed on third-party ticketing apps, so the platform has **no
real redemption figure**, and attendance is kept out of reports too (client,
1 Dec): the report has no redemption or verified-attendance tile or funnel
step, and the AI never receives `codes_redeemed` / `redemption_rate_pct` /
`checked_in` / `attendance_rate_pct`. The AI
is also told not to restate attendance/check-ins or codes issued and never
to write "so far" / "to date" / "at the time of reporting" — those numbers
keep moving after the report is made and read as failures on a pre-event
survey. As a guarantee, `tidyReportNarrative()` (`campaign-report.ts`)
drops any such sentence from the summary, sections and caveats when a
report is saved **and** when it is shown or downloaded, so older reports are
cleaned too.

### Advanced analysis (Dec 2026)

`src/lib/analysis/advanced.ts`, rendered by `src/components/reports/AdvancedCharts.tsx`
and the Word export. All computed in code; the AI is given the results (with
rules on how to word them) and may quote them, never compute them.

- **Significance** of each before/after change: two-proportion z-test for an
  answer share, Welch z-test for an average (needs `sd` on the figures, so
  averages on reports made before this show no test). 95% level, both sides
  ≥ 10 answers or "Too few to test". Computed at render time, so older
  reports get it.
- **Margin of error** on each chart: ±98/√n points (95%, worst case).
- **Net scores**: a whole-number 0–10 question that isn't a count/amount
  (`NOT_A_RATING`) is a rating scale (5, 7 or 10 points). Positive minus
  negative share; a 0–10 "recommend" question uses NPS bands (0–6 / 7–8 /
  9–10). Worked out from stored figures, so older reports get it.
- **Differences between groups**: each rating (average) or single-choice
  question (% giving the most common answer) split by each demographic
  question; the splits with the biggest gap, one per question, six at most.
  "Prefer not to say"-type answers aren't groups. **Groups under 5 people are
  hidden for everyone** — stored as `n: 0, value: null` — and the "shown
  groups together" figure leaves them out, so a hidden group can't be worked
  back out. Needs respondent rows, so only reports generated from Dec 2026
  have it (press "Generate report now" to remake an older one).
- **Timeline**: passed responses per UK day, gaps filled (up to 120 days).

Stored on `figures.report.advanced`; every field is optional, so older
reports render as before.

### Cross-question analysis, and how sure it is (29 Dec 2026)

`breakdowns.ts`, `insights.ts` and `stats.ts`, for automatic and playground reports:

- Every split and driver is tested (Fisher's exact, Welch's t, correlation) and
  corrected for how many were compared (5% false discovery rate). Only what
  survives reads "likely a real difference" / "clear link"; the rest is still
  shown, as "could be chance" or "early sign only".
- **The team always gets the analysis**, automatic or playground, from 1 passed
  response, with groups down to 2 people (31 Dec 2026).
- **Brands still need 5.** Publishing and brand survey data need 5 responses, as
  the brand terms and privacy page promise. The brand's copy hides every group
  under 5, on hand-made reports too (demographics found by column name), plus the next smallest group when a hidden one
  could be worked out by subtraction (`suppressSmallGroups`, `hideSmallGroups`).
- Rating scales come from the survey's own settings where they're known.

## Inputs

Each report keeps the two files it was made from (admin-only, downloadable
from the report page, deleted with the report — `analysis_report_inputs`):

- **responses.csv** — the same anonymised one-row-per-respondent file as the
  admin download (no names, emails, phones or dates of birth; contact details
  in open text masked; hidden questions left out), **passed responses only**.
- **context.json** — survey (questions, response counts), campaign
  (objectives, expected outcomes, package, target), brand, event (date, venue,
  category, capacity, audience) and the measurement figures. Never the
  platform's margin.

The AI receives the per-question figures computed from the CSV, a sample of
written answers, the comparison and the context — never respondent rows.

## When a survey closes

| Survey | Closes when |
|---|---|
| Pre-event | the event's day has ended (event time zone), or the event is marked completed |
| Post-event | the campaign is completed or closed |
| Either | the survey is archived; the campaign is closed/completed; the event is cancelled with no replacement |

- **Responses held for review** (pending/review) when it closes: the report
  waits until they're decided, or 48 hours, whichever comes first, then uses
  passed responses only and says how many were left out.
- **0 passed responses**: no report; admins are told.
- **1–4 passed**: figures only, no AI write-up; can't be published (brands see
  reports from 5 responses).
- **AI not set up / fails**: the figures are saved straight away; a failure is
  logged (`survey_failures`, shown on Reports → AI analysis) and retried
  automatically until the AI service is back; admins are told (0146).
- **Campaign reopened and closed again**: a new version (v2…); the old one,
  published or not, is kept.
- **Surveys already closed when 0127 was applied** get no report
  automatically. Use **Generate report now** on the survey's results page —
  it also works for a survey that's still open, or to re-run one.

## Setup (once per environment)

1. Apply `0127_survey_auto_reports.sql` (after 0126).
2. `OPENAI_API_KEY` must be set in Vercel for the write-up (already used by the
   analysis playground). Without it the reports are figures only.
3. Schedule the worker every 15 minutes with Supabase `pg_cron` (Vercel Hobby
   has no sub-daily cron), the same way as the email outbox
   (`docs/email-setup.md` — the `cron_secret` Vault secret is already there):

   ```sql
   select cron.schedule('survey-reports', '*/15 * * * *', $$
     select net.http_get(
       url     := 'https://<production-origin>/api/cron/survey-reports',
       headers := jsonb_build_object(
         'Authorization',
         'Bearer ' || (select decrypted_secret from vault.decrypted_secrets
                        where name = 'cron_secret')),
       timeout_milliseconds := 300000
     );
   $$);
   ```

   Closing/completing a campaign, archiving a survey and "Generate report now"
   also start the worker straight away; the schedule is what catches the
   time-based closes (the event day ending) and the 48 h waits.

## Checking it

- Admin → **Surveys → (a survey) → Results** → *Campaign Performance Report*
  shows the job (queued / waiting for held responses / being generated) and
  the reports, with **Generate report now**.
- Admin → **Reporting & analysis → Analysis playground** lists them with
  *Automatic* and *Draft — needs review* tags.
- `select status, outcome, close_reason, attempts, last_error from survey_report_jobs order by created_at desc;`
- Every generation is in `admin_audit_log` (`survey_report.generate`), as is
  every input download (`survey_report.inputs_download`).
