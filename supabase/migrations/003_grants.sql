-- InvoiceFlow migration 003 — grant table privileges to the authenticated role.
--
-- Root cause of the live "permission denied for table ..." errors: tables
-- created by raw SQL get NO grants by default, so the app's queries failed
-- even though row-level security policies existed. The RLS policies still
-- enforce that a user only ever sees their own rows; these grants only let
-- the authenticated role reach the tables at all. The anon role needs no
-- table access (all table reads happen after sign-in).

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.customers to authenticated;
grant select, insert, update, delete on public.invoices to authenticated;
grant select, insert, update, delete on public.templates to authenticated;
grant select, insert, update, delete on public.reminder_settings to authenticated;
grant select, insert, update, delete on public.reminder_logs to authenticated;
grant select, insert, update, delete on public.team_members to authenticated;
grant select, insert, update, delete on public.checkout_intents to authenticated;

-- Confirm the grants landed (returns 8 rows, one per table).
select table_name, privilege_type
from information_schema.role_table_grants
where grantee = 'authenticated'
  and table_schema = 'public'
  and table_name in ('profiles','customers','invoices','templates','reminder_settings','reminder_logs','team_members','checkout_intents')
order by table_name, privilege_type;
