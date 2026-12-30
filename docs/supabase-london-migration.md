# Moving Supabase from Singapore to London

A project's region is fixed when it's created, so this is a **new project in
West Europe (London), `eu-west-2`**, with everything copied into it.

Old project: `oalqfzaejflgrtyfrrrb` (the one the live site uses). Check the ref
in Supabase before starting.

> **Status:** written 29 Dec 2026 and **not yet run**. The scripts were tested on
> a local database and a stand-in Storage service, not on Supabase. The dump and
> restore commands come from search summaries of Supabase's guides, which could
> not be opened directly: read
> [Backup and restore using the CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)
> and follow it where it differs. **Rehearse first** (steps 1–6 into a throwaway
> London project, without touching Vercel).

## What moves how

| Thing | How |
|---|---|
| Tables, functions, RLS, users and password hashes | Dump and restore (steps 3–4) |
| Our triggers on `auth.users`, Storage policies | **Not in the dump** – `export-from-old.sql` (step 5) |
| Files in Storage | `copy-storage.mjs` (step 6) |
| File addresses saved in rows | `rewrite-urls.sql` (step 5) |
| Vault secrets (cron secret, Stripe keys) | Typed in again (steps 2, 8) |
| Scheduled jobs (`pg_cron`) | Re-created at cutover (step 8) |
| Auth settings, Google sign-in | By hand (step 2) |
| App configuration | Vercel variables (step 7) |

## You need

- A computer with the Supabase CLI, Docker (the CLI dumps through it), `psql`
  and this repository (`npm install` done).
- For both projects: the **Session pooler** connection string (Connect button)
  with the database password, and the service-role key.
- A quiet hour: no open survey, no event that day, no campaign sending. The app
  has **no maintenance mode**, so anything written after the dump is left behind.

The dump files hold every user's personal data. Keep them off shared drives and
out of git, and delete them when the move is signed off. Don't paste passwords or
keys into chat.

## 1. Note what the old project has

In the old project's SQL editor run `scripts/region-move/export-from-old.sql`
(save all three results) and `scripts/region-move/row-counts.sql`.

## 2. Create the London project

- Region **West Europe (London)**, same or larger compute, same Postgres major version.
- Database → Extensions: enable `pg_cron` and `pg_net`.
- Authentication: copy the Site URL, redirect URLs, password rules, rate limits
  and SMTP settings from the old project, screen by screen.
- Authentication → Providers → Google: same Client ID and secret. In Google
  Cloud, **add** `https://NEWREF.supabase.co/auth/v1/callback` (keep the old one).
- Vault: create `cron_secret` with the same value as Vercel's `CRON_SECRET`.

## 3. Freeze and dump

Announce the window, then on the old project unschedule the jobs so it stops
sending email: `select cron.unschedule(jobname) from cron.job;` (you saved the
definitions in step 1). Run `row-counts.sql` again for the numbers to match.

```bash
supabase db dump --db-url "$OLD_DB_URL" -f roles.sql --role-only
```

```bash
supabase db dump --db-url "$OLD_DB_URL" -f schema.sql
```

```bash
supabase db dump --db-url "$OLD_DB_URL" -f data.sql --use-copy --data-only
```

## 4. Restore

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file roles.sql --file schema.sql \
  --command 'SET session_replication_role = replica' \
  --file data.sql --dbname "$NEW_DB_URL"
```

It is all or nothing. If `roles.sql` fails on a Supabase-managed role, comment
out that line and run again. `session_replication_role = replica` stops triggers
firing while rows load (otherwise every user would get a second profile and
notifications would be sent again).

## 5. Finish the database (new project)

1. Run the statements printed by the first query of `export-from-old.sql`.
   Without them **new sign-ups get no profile** and nobody can upload.
2. In `scripts/region-move/rewrite-urls.sql` set `OLDREF` and `NEWREF`, run it.
3. Clear the dead Vault pointers. Skip this and re-entering a Stripe key appears
   to work but saves nothing:

   ```sql
   update payment_credentials set secret_key_vault_id = null, webhook_secret_vault_id = null;
   ```

4. Run `row-counts.sql` and compare with step 3.

## 6. Copy the files

```bash
OLD_URL=https://OLDREF.supabase.co OLD_SERVICE_KEY=... \
NEW_URL=https://NEWREF.supabase.co NEW_SERVICE_KEY=... \
node scripts/region-move/copy-storage.mjs
```

It must end with `0 failed`; run it again if not.

## 7. Switch the app

In Vercel → Settings:

- Environment variables (Production): `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` → the new project's.
  Note the old values first.
- Functions → Region: **London (`lhr1`)**, so the app sits next to the database.
- **Redeploy.** The `NEXT_PUBLIC_` values are built in, so saving alone changes nothing.

Everyone signs in again. Stripe and Resend webhooks point at the app, so they
don't change.

## 8. Straight after the switch

1. Run the statements printed by the second query of `export-from-old.sql` to
   re-create the scheduled jobs.
2. Admin → payment settings: enter the Stripe test and live keys and webhook
   secrets again, verify, and check the mode.
3. Point local `.env.local` files at the new project.

## 9. Check

- [ ] Sign in with an existing password, and with Google
- [ ] Sign up a new account: welcome email arrives and the profile exists
- [ ] Forgot password
- [ ] An existing profile picture and an event image load; upload a new one
- [ ] Open a private file (chat attachment or brand file)
- [ ] Answer a test survey; results update
- [ ] Admin payment settings show both keys as verified
- [ ] After 15 minutes: `select jobname, status, start_time from cron.job_run_details join cron.job using (jobid) order by start_time desc limit 10;`

## If it goes wrong

Put the old three values back in Vercel, redeploy, and run the saved
`cron.schedule` statements on the old project. The old database is untouched, but
anything written to London in between stays there, so decide quickly.

Keep the Singapore project for a few weeks (old emails may link to its images),
then pause it before deleting it. Update the project ref in `docs/qa-creds.md`
and `lessons.md`.
