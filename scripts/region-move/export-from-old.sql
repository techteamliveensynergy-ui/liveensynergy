-- Run in the OLD project's SQL editor. Read-only. Each query prints statements
-- or names that the dump does not carry across; save the results of each.
set search_path = '';

-- 1. Our triggers on Supabase's own tables, and the Storage access policies.
--    Run the printed statements in the NEW project after the restore.
select pg_catalog.pg_get_triggerdef(t.oid) || ';' as statement
  from pg_catalog.pg_trigger t
  join pg_catalog.pg_class c on c.oid = t.tgrelid
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  join pg_catalog.pg_proc p on p.oid = t.tgfoid
  join pg_catalog.pg_namespace pn on pn.oid = p.pronamespace
 where not t.tgisinternal and n.nspname in ('auth', 'storage') and pn.nspname = 'public'
union all
select pg_catalog.format(
         'drop policy if exists %I on %I.%I; create policy %I on %I.%I as %s for %s to %s%s%s;',
         policyname, schemaname, tablename, policyname, schemaname, tablename, permissive, cmd,
         (select pg_catalog.string_agg(pg_catalog.quote_ident(r::text), ', ') from pg_catalog.unnest(roles) r),
         coalesce(' using (' || qual || ')', ''),
         coalesce(' with check (' || with_check || ')', ''))
  from pg_catalog.pg_policies
 where schemaname = 'storage';

-- 2. Scheduled jobs.
select pg_catalog.format('select cron.schedule(%L, %L, %L);', jobname, schedule, command) as statement
  from cron.job order by jobname;

-- 3. Names of the Vault secrets to re-create (names only, never the values).
select name from vault.secrets order by name;
