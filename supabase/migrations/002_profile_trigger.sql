-- InvoiceFlow migration 002 — seed new users server-side on signup.
--
-- Fixes "permission denied for table profiles": the app used to insert the
-- profile from the browser right after sign-up, but with email confirmation
-- turned on sign-up returns no session, so row-level security blocked the
-- insert (auth.uid() was null). A trigger on auth.users now seeds every new
-- user (profile + 4 default templates + reminder settings), and the backfill
-- at the bottom seeds any user created before this migration.

create or replace function public.seed_user(p_user_id uuid, p_business_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, business_name, plan, trial_ends_at)
  values (p_user_id, nullif(p_business_name, ''), 'free', null)
  on conflict (id) do nothing;

  insert into public.templates (user_id, key, subject, body)
  values
    (p_user_id, 'friendly', 'Friendly reminder: Invoice {{invoice_number}} is due soon', $body$Hi {{customer_name}},

Just a friendly reminder that invoice {{invoice_number}} for {{amount}} {{currency}} is due on {{due_date}}.

You can pay at your convenience. If you have already paid, please ignore this message.

Thank you,
{{business_name}}$body$),
    (p_user_id, 'due_today', 'Invoice {{invoice_number}} is due today', $body$Hi {{customer_name}},

Invoice {{invoice_number}} for {{amount}} {{currency}} is due today ({{due_date}}).

Please arrange payment when you get a moment. Reply to this email if you have any questions.

Thank you,
{{business_name}}$body$),
    (p_user_id, 'overdue', 'Overdue: Invoice {{invoice_number}} for {{amount}} {{currency}}', $body$Hi {{customer_name}},

Invoice {{invoice_number}} for {{amount}} {{currency}} was due on {{due_date}} and is now overdue.

Please arrange payment as soon as possible. If there is an issue with the invoice, let us know and we will help.

Thank you,
{{business_name}}$body$),
    (p_user_id, 'final', 'Final reminder: Invoice {{invoice_number}} is overdue', $body$Hi {{customer_name}},

This is a final reminder that invoice {{invoice_number}} for {{amount}} {{currency}}, due on {{due_date}}, is still unpaid.

Please pay within the next 7 days to avoid further action. If you have already paid, please send us the payment confirmation.

Thank you,
{{business_name}}$body$)
  on conflict (user_id, key) do nothing;

  insert into public.reminder_settings (user_id, before_3, on_due, after_3, after_7)
  values (p_user_id, true, true, true, true)
  on conflict (user_id) do nothing;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_user(new.id, new.raw_user_meta_data ->> 'business_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill: seed every existing user who has no profile row yet.
select public.seed_user(u.id, u.raw_user_meta_data ->> 'business_name')
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;
