-- InvoiceFlow migration 004 — grant table privileges to the service_role.
--
-- Root cause of the broken manual-reminder flow ("Invoice not found."):
-- migration 003 granted the tables only to the `authenticated` role, so the
-- app's browser reads/writes worked, but the server-side API routes
-- (manual reminder send, automatic reminder check) use the service-role
-- key — and `service_role` itself had no grants at all. PostgREST
-- confirmed: "permission denied for table invoices ... GRANT SELECT ON
-- public.invoices TO service_role". RLS is bypassed by the service role;
-- these grants only let it reach the tables. The routes still check that
-- the invoice belongs to the signed-in user before doing anything.

grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.customers to service_role;
grant select, insert, update, delete on public.invoices to service_role;
grant select, insert, update, delete on public.templates to service_role;
grant select, insert, update, delete on public.reminder_settings to service_role;
grant select, insert, update, delete on public.reminder_logs to service_role;
grant select, insert, update, delete on public.team_members to service_role;
grant select, insert, update, delete on public.checkout_intents to service_role;

-- Confirm the grants landed (returns 32 rows: 8 tables x 4 privileges).
select table_name, privilege_type
from information_schema.role_table_grants
where grantee = 'service_role'
  and table_schema = 'public'
  and table_name in ('profiles','customers','invoices','templates','reminder_settings','reminder_logs','team_members','checkout_intents')
order by table_name, privilege_type;
