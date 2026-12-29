-- Run in BOTH projects and compare. Exact row counts; read-only.
select table_schema || '.' || table_name as "table",
       (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from %I.%I', table_schema, table_name), false, true, '')))[1]::text::bigint as rows
  from information_schema.tables
 where table_type = 'BASE TABLE'
   and (table_schema = 'public' or (table_schema, table_name) in (('auth','users'), ('auth','identities'), ('storage','objects')))
 order by 1;
