"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/components/AppShell";
import { agingBuckets, computeStatus, monthlySummary } from "@/lib/reminders";
import { formatDate, formatMoney, todayString } from "@/lib/format";
import { isProOrBetter, type Invoice } from "@/lib/types";
import { Button, Card, EmptyState, Loading, StatusBadge } from "@/components/ui";

function StatCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "green" | "red" | "orange";
}) {
  const toneClass =
    tone === "green"
      ? "text-green-700"
      : tone === "red"
        ? "text-red-700"
        : tone === "orange"
          ? "text-orange-700"
          : "text-navy-900";
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${toneClass}`}>{value}</p>
      {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
    </Card>
  );
}

export default function DashboardPage() {
  const { profile, loading: profileLoading } = useProfile();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from("invoices")
      .select("*")
      .order("due_date", { ascending: true })
      .then(({ data, error: err }) => {
        if (!alive) return;
        if (err) setError(err.message);
        else setInvoices((data as Invoice[]) ?? []);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const today = todayString();
  const stats = useMemo(() => {
    const total = invoices.length;
    const paid = invoices.filter((i) => i.status === "paid");
    const unpaid = invoices.filter((i) => i.status !== "paid");
    const overdue = invoices.filter((i) => computeStatus(i, today) === "overdue");
    const upcoming = invoices.filter((i) => computeStatus(i, today) === "upcoming");
    const outstanding = unpaid.reduce((s, i) => s + Number(i.amount), 0);
    const paidTotal = paid.reduce((s, i) => s + Number(i.amount), 0);
    return { total, paidCount: paid.length, unpaidCount: unpaid.length, overdue, upcoming, outstanding, paidTotal };
  }, [invoices, today]);

  const buckets = useMemo(() => agingBuckets(invoices, today), [invoices, today]);
  const monthly = useMemo(() => monthlySummary(invoices, today, 6), [invoices, today]);
  const maxMonthly = Math.max(1, ...monthly.map((m) => m.invoiced));
  const attention = useMemo(
    () =>
      invoices
        .filter((i) => computeStatus(i, today) === "overdue")
        .sort((a, b) => a.due_date.localeCompare(b.due_date))
        .slice(0, 5),
    [invoices, today],
  );

  const planLabel = profile
    ? isProOrBetter(profile.plan, profile.trial_ends_at)
      ? profile.plan === "business"
        ? "Business"
        : "Pro"
      : profile.plan === "free" && profile.trial_ends_at && new Date(profile.trial_ends_at) > new Date()
        ? "Pro trial"
        : "Free"
    : "";

  if (profileLoading || loading) return <Loading label="Loading your dashboard…" />;
  if (error) return <p className="py-10 text-center text-sm text-red-600">{error}</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-slate-500">
            {profile?.business_name ? `Welcome back, ${profile.business_name}.` : "Welcome back."}{" "}
            {planLabel ? `You are on the ${planLabel} plan.` : ""}
          </p>
        </div>
        <Link href="/app/invoices/new">
          <Button>+ New invoice</Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total invoices" value={String(stats.total)} />
        <StatCard label="Total paid" value={formatMoney(stats.paidTotal, "USD")} sub={`${stats.paidCount} invoices`} tone="green" />
        <StatCard
          label="Outstanding"
          value={formatMoney(stats.outstanding, "USD")}
          sub={`${stats.unpaidCount} unpaid`}
          tone={stats.outstanding > 0 ? "orange" : undefined}
        />
        <StatCard
          label="Overdue"
          value={String(stats.overdue.length)}
          sub={stats.overdue.length > 0 ? "Needs a reminder" : "Nothing overdue"}
          tone={stats.overdue.length > 0 ? "red" : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-semibold">Invoiced vs paid — last 6 months</h2>
          {monthly.every((m) => m.invoiced === 0) ? (
            <EmptyState title="No invoices yet" hint="Create your first invoice to see the chart." />
          ) : (
            <div className="mt-4 space-y-3">
              {monthly.map((m) => (
                <div key={m.month}>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{m.month}</span>
                    <span>
                      {formatMoney(m.invoiced, "USD")} invoiced · {formatMoney(m.paid, "USD")} paid
                    </span>
                  </div>
                  <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${Math.round((m.invoiced / maxMonthly) * 100)}%` }}
                    />
                  </div>
                  <div className="mt-0.5 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-green-500"
                      style={{ width: `${Math.round((m.paid / maxMonthly) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="text-xs text-slate-500">
                <span className="text-brand-600">■</span> Invoiced{" "}
                <span className="ml-2 text-green-600">■</span> Paid
              </p>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold">Ageing — unpaid invoices</h2>
          <div className="mt-4 space-y-2">
            {buckets.map((b) => (
              <div key={b.label} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0">
                <span>{b.label}</span>
                <span className="font-medium">
                  {b.count} · {formatMoney(b.total, "USD")}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Needs attention — overdue</h2>
          <Link href="/app/invoices" className="text-sm font-medium text-brand-600 hover:underline">
            All invoices →
          </Link>
        </div>
        {attention.length === 0 ? (
          <EmptyState title="Nothing overdue" hint="When an invoice passes its due date unpaid, it will show up here." />
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {attention.map((inv) => (
              <Link key={inv.id} href={`/app/invoices/${inv.id}`} className="flex items-center justify-between py-3 text-sm hover:bg-slate-50">
                <span>
                  <span className="font-medium">{inv.number}</span>{" "}
                  <span className="text-slate-500">· {inv.customer_name}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-slate-500">due {formatDate(inv.due_date)}</span>
                  <span className="font-medium">{formatMoney(Number(inv.amount), inv.currency)}</span>
                  <StatusBadge status="overdue" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
