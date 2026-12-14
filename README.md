# InvoiceFlow — Automatic Invoice Reminder SaaS

InvoiceFlow helps freelancers, small agencies and small businesses get paid
on time. It tracks unpaid invoices and automatically reminds customers — 3
days before the due date, on the due date, and 3 and 7 days after.

**Stack:** Next.js 14 (App Router, TypeScript) + Tailwind CSS + Supabase
(Auth + Postgres with row-level security) + Resend (email). Billing is
structured for Paddle or Lemon Squeezy (merchant-of-record providers that
work for Pakistan-based founders). Stripe is intentionally **not** used:
it does not support Pakistan-based businesses directly.

## Features

- **Auth** — sign up, log in, log out, forgot-password (Supabase Auth email).
  Every user sees only their own data (RLS policies in
  `supabase/migrations/001_init.sql`).
- **Dashboard** — total invoices, total paid, total unpaid, overdue count,
  upcoming payments, total outstanding, invoiced-vs-paid chart (6 months),
  ageing buckets.
- **Invoices** — create (customer name + email, invoice number, amount +
  currency, issue/due date, description), edit, delete, mark paid/unpaid.
  Statuses (paid / unpaid / overdue / upcoming) are computed from the due
  date and payment state.
- **Customers** — save customers, see payment history and outstanding balance.
- **Reminder engine** — per-user schedule (3 days before, on due date, 3 and
  7 days after; customisable). A daily check (`POST /api/reminders/check`,
  protected by `CRON_SECRET`) queues due reminders. Duplicate protection:
  a unique constraint on `(invoice_id, type, scheduled_date)` means the
  same reminder can never be queued twice. A delivery log shows every
  reminder queued / sent / failed, with its full text.
- **Email templates** — 4 editable templates (friendly reminder, due today,
  overdue, final reminder) with live preview using a sample invoice.
- **Pricing** — Free (5 invoices/month, manual reminders), Pro $5/month
  (unlimited, automatic reminders, custom templates), Business $12/month
  (Pro + team members, advanced reports, customer management). 14-day Pro
  trial works without a card. Choosing Upgrade saves the user's place in
  `checkout_intents` and clearly says checkout is not connected yet — no
  payment is ever taken before a provider is connected.
- **Settings, Privacy Policy and Terms pages.**
- **Design** — Stripe/Linear-inspired: white background, dark navy text,
  soft blue accents, green = paid, orange = upcoming, red = overdue.
  Responsive: sidebar on desktop, bottom tabs on mobile.

## Honest limits (by design, stated in the app too)

- **No email provider connected yet:** reminders are queued in the delivery
  log with their full text (copy it, or open it in your mail app). Nothing
  is ever marked "sent" unless it really was sent. Connect Resend to send
  automatically.
- **No checkout connected yet:** trials work and upgrade choices are saved,
  but no card is charged. Connect Paddle or Lemon Squeezy to take payments.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the Supabase values at minimum
npm run dev                  # http://localhost:3000
npm run test:unit            # pure-logic unit tests (no services needed)
npm run build                # production build (must pass with no errors)
```

## Deploy (free tiers)

### 1. Supabase (free tier)
1. Create a project at https://supabase.com/dashboard
2. In the SQL editor, run `supabase/migrations/001_init.sql` (creates the
   tables and row-level security policies).
3. In Authentication → URL Configuration, set the Site URL to your Vercel
   URL (e.g. `https://invoiceflow.vercel.app`) and add it as a redirect URL.
4. Copy the Project URL and anon key, and the service-role key, into the
   environment variables below.

### 2. Vercel (free tier)
1. Push this folder to a GitHub repository.
2. Import it in Vercel (https://vercel.com/new) — framework preset: Next.js.
3. Add the environment variables (below) in Project Settings → Environment
   Variables, then Deploy.
4. Schedule the daily reminder check. The endpoint `POST
   /api/reminders/check` only runs with `CRON_SECRET` (header
   `Authorization: Bearer <secret>` or `?secret=<secret>`). Vercel Cron
   cannot send custom headers, so use an external scheduler that can — for
   example cron-job.org (free) or a GitHub Actions schedule — calling once
   a day:
   `POST https://<your-domain>/api/reminders/check` with header
   `Authorization: Bearer <CRON_SECRET>`.

### 3. Resend (free tier) — when ready to send real emails
1. Create an account at https://resend.com and verify a sending domain.
2. Create an API key and set `RESEND_API_KEY` and `RESEND_FROM`
   (e.g. `InvoiceFlow <reminders@yourdomain.com>`) in Vercel.
3. Redeploy. Queued reminders will then send automatically; the log shows
   them as "sent".

## Environment variables

See `.env.example`. Required for launch: `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`CRON_SECRET`, `NEXT_PUBLIC_APP_URL`. Optional until then: `RESEND_API_KEY`,
`RESEND_FROM`, and the Paddle/Lemon Squeezy keys (see `lib/billing.ts`).

## What is still needed to go live

1. **Supabase project** — create it, run the migration, set the Site URL.
2. **Vercel project** — connect the repo, set env vars, deploy.
3. **Resend account + verified domain** — for real reminder emails.
4. **Paddle or Lemon Squeezy account** — for paid checkout (see
   `lib/billing.ts` for the exact integration points: `createCheckout` and
   `handleWebhook`, plus the price/variant ID env vars).
5. **A domain name** (optional but recommended) — point it at Vercel.
6. **Testing with real users** — the ChatGPT plan's advice: show it to 20
   freelancers, aim for 3 paying customers before spending on anything.

## Project structure

```
app/                  Next.js App Router pages
  page.tsx            Landing page
  pricing/            Public pricing page
  login/ signup/      Auth pages
  forgot-password/    Password reset request
  reset-password/     Password reset (from email link)
  privacy/ terms/     Legal pages
  app/                Signed-in area (sidebar layout)
    page.tsx          Dashboard
    invoices/         List / new / detail + edit
    customers/        List / detail with payment history
    templates/        Editable email templates + preview
    reminders/        Schedule settings + delivery log
    settings/         Business name, plan, trial, team
  api/
    reminders/check/  Daily automatic reminder check (CRON_SECRET)
    reminders/send/   Manual reminder send (signed-in user)
    billing/intent/   Save an upgrade choice (checkout not live yet)
components/           UI primitives + app shell (sidebar/bottom tabs)
lib/
  supabase.ts         Browser Supabase client
  reminderService.ts  Reminder engine (queue, dedupe, send via Resend)
  reminders.ts        Pure logic: statuses, due reminders, ageing, charts
  reminders.test.ts   Unit tests for the pure logic
  templates.ts        Default templates + placeholder rendering
  billing.ts          Checkout provider module (Paddle/Lemon Squeezy ready)
  types.ts            Shared types + plan definitions
  format.ts           Money/date formatting
  seed.ts             Seeds a new user's profile/templates/settings
supabase/migrations/  001_init.sql — tables + row-level security
```
