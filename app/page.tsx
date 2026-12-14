import Link from "next/link";
import { PLANS } from "@/lib/types";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-navy-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <span className="text-xl font-bold">
          Invoice<span className="text-brand-600">Flow</span>
        </span>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/pricing" className="hidden font-medium text-slate-600 hover:text-navy-900 sm:block">
            Pricing
          </Link>
          <Link href="/login" className="font-medium text-slate-600 hover:text-navy-900">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
          >
            Start free
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="py-14 text-center sm:py-20">
          <h1 className="mx-auto max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
            Get paid on time, without chasing invoices
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
            InvoiceFlow tracks your unpaid invoices and automatically reminds
            your customers — 3 days before, on the due date, and after — so
            you stop doing the awkward follow-up.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="rounded-lg bg-brand-600 px-6 py-3 font-medium text-white hover:bg-brand-700"
            >
              Start free — no card needed
            </Link>
            <Link
              href="/pricing"
              className="rounded-lg border border-slate-300 px-6 py-3 font-medium hover:bg-slate-50"
            >
              See pricing
            </Link>
          </div>
          <p className="mt-4 text-sm text-slate-500">
            Free plan: 5 invoices a month · Pro: $5/month · Business: $12/month
          </p>
        </section>

        <section className="grid gap-4 pb-16 sm:grid-cols-3">
          {[
            {
              title: "Automatic reminders",
              text: "Friendly emails go out before, on, and after the due date. You set the schedule once; InvoiceFlow does the chasing.",
            },
            {
              title: "A clear dashboard",
              text: "See what is paid, unpaid, overdue and outstanding at a glance, with ageing buckets and monthly totals.",
            },
            {
              title: "Customers in one place",
              text: "Save customers, see their payment history and outstanding balance, and keep every invoice tied to the right person.",
            },
          ].map((f) => (
            <div key={f.title} className="rounded-xl border border-slate-200 p-5">
              <h2 className="font-semibold">{f.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </section>

        <section className="pb-20">
          <h2 className="text-center text-2xl font-bold">Simple pricing</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {(Object.keys(PLANS) as Array<keyof typeof PLANS>).map((key) => {
              const plan = PLANS[key];
              return (
                <div
                  key={key}
                  className={`rounded-xl border p-5 ${
                    key === "pro" ? "border-brand-600 ring-2 ring-brand-100" : "border-slate-200"
                  }`}
                >
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  <p className="mt-1 text-3xl font-bold">
                    {plan.price}
                    <span className="text-base font-normal text-slate-500">/month</span>
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-slate-600">
                    {plan.features.map((f) => (
                      <li key={f}>✓ {f}</li>
                    ))}
                  </ul>
                  <Link
                    href="/signup"
                    className="mt-5 block rounded-lg bg-navy-900 px-4 py-2 text-center text-sm font-medium text-white hover:bg-navy-800"
                  >
                    {key === "free" ? "Start free" : "Try 14 days free"}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-sm text-slate-500 sm:px-6">
          <span>© 2026 InvoiceFlow</span>
          <span className="flex gap-4">
            <Link href="/privacy" className="hover:text-navy-900">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-navy-900">
              Terms of Service
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
