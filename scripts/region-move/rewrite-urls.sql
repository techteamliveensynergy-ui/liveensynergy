-- Run in the NEW project after the restore. Public file addresses saved in the
-- database carry the old project's host; this points them at the new one.
-- Replace OLDREF and NEWREF (the project refs) in the two lines below.
-- Safe to run again. Prints one notice per column it changed.
do $$
declare
  v_old text := 'OLDREF.supabase.co';
  v_new text := 'NEWREF.supabase.co';
  c record;
  n bigint;
begin
  if v_old like 'OLDREF%' or v_new like 'NEWREF%' then
    raise exception 'Set v_old and v_new first.';
  end if;
  -- Triggers off for this block only: history tables refuse edits, and this is
  -- an address change, not a new event.
  set local session_replication_role = replica;
  for c in
    select col.table_name, col.column_name, col.udt_name
      from information_schema.columns col
      join information_schema.tables t using (table_schema, table_name)
     where col.table_schema = 'public' and t.table_type = 'BASE TABLE'
       and col.is_generated = 'NEVER'
       and col.udt_name in ('text', 'varchar', 'json', 'jsonb', '_text', '_varchar')
  loop
    execute format(
      'update public.%I set %I = replace(%I::text, %L, %L)::%s where %I::text like %L',
      c.table_name, c.column_name, c.column_name, v_old, v_new,
      case c.udt_name when '_text' then 'text[]' when '_varchar' then 'varchar[]' else c.udt_name end,
      c.column_name, '%' || v_old || '%');
    get diagnostics n = row_count;
    if n > 0 then raise notice '%.%: % rows', c.table_name, c.column_name, n; end if;
  end loop;
end $$;
