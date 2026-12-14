-- InvoiceFlow schema — run in the Supabase SQL editor or with `supabase db push`.
-- Every table is owned by a user (user_id) and protected by row-level
-- security: a user can only ever see their own rows.

create extension if not exists pgcrypto;

-- Profiles (one row per auth user)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  business_name text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'business')),
  trial_ends_at timestamptz,
  created_at timestamptz not null default now()
);

-- Customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  email text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- Invoices
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  number text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'USD',
  issue_date date not null,
  due_date date not null,
  description text,
  status text not null default 'unpaid' check (status in ('paid', 'unpaid')),
  created_at timestamptz not null default now()
);
create index if not exists invoices_user_id_idx on public.invoices (user_id);
create index if not exists invoices_due_date_idx on public.invoices (due_date);

-- Reminder templates (one row per user per template key)
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  subject text not null,
  body text not null,
  updated_at timestamptz not null default now(),
  unique (user_id, key)
);

-- Per-user reminder schedule settings
create table if not exists public.reminder_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  before_3 boolean not null default true,
  on_due boolean not null default true,
  after_3 boolean not null default true,
  after_7 boolean not null default true,
  from_name text,
  from_email text
);

-- Reminder delivery log. The unique constraint is the duplicate
-- protection: the same reminder type for the same invoice on the same
-- scheduled date can only ever be queued once.
create table if not exists public.reminder_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  customer_email text not null,
  type text not null check (type in ('before_3', 'due', 'after_3', 'after_7', 'manual')),
  scheduled_date date not null,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed')),
  subject text not null,
  body text not null,
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (invoice_id, type, scheduled_date)
);
create index if not exists reminder_logs_user_id_idx on public.reminder_logs (user_id);

-- Team members (Business plan)
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'member',
  status text not null default 'invited' check (status in ('invited', 'active')),
  created_at timestamptz not null default now(),
  unique (user_id, email)
);

-- Checkout intents: a user choosing Upgrade before a payment provider is
-- connected. Records their place in line; no payment is ever taken here.
create table if not exists public.checkout_intents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null check (plan in ('pro', 'business')),
  created_at timestamptz not null default now()
);

-- Row-level security: users only ever access their own rows.
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.invoices enable row level security;
alter table public.templates enable row level security;
alter table public.reminder_settings enable row level security;
alter table public.reminder_logs enable row level security;
alter table public.team_members enable row level security;
alter table public.checkout_intents enable row level security;

drop policy if exists "own rows" on public.profiles;
create policy "own rows" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own rows" on public.customers;
create policy "own rows" on public.customers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on public.invoices;
create policy "own rows" on public.invoices
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on public.templates;
create policy "own rows" on public.templates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on public.reminder_settings;
create policy "own rows" on public.reminder_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on public.reminder_logs;
create policy "own rows" on public.reminder_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on public.team_members;
create policy "own rows" on public.team_members
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on public.checkout_intents;
create policy "own rows" on public.checkout_intents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
