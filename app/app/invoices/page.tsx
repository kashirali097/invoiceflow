"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { computeStatus } from "@/lib/reminders";
import { formatDate, formatMoney, todayString } from "@/lib/format";
import type { Invoice } from "@/lib/types";
import { Button, Card, EmptyState, ErrorBox, Loading, StatusBadge } from "@/components/ui";

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from("invoices")
      .select("*")
      .order("due_date", { ascending: false })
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
  const shown = invoices.filter((inv) => {
    if (filter === "all") return true;
    return computeStatus(inv, today) === filter;
  });

  if (loading) return <Loading label="Loading invoices…" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Invoices</h1>
        <Link href="/app/invoices/new">
          <Button>+ New invoice</Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "unpaid", "upcoming", "overdue", "paid"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-sm font-medium capitalize ${
              filter === f ? "bg-navy-900 text-white" : "bg-white text-slate-600 border border-slate-300"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <ErrorBox message={error} />

      <Card>
        {shown.length === 0 ? (
          <EmptyState
            title={invoices.length === 0 ? "No invoices yet" : "Nothing matches this filter"}
            hint="Create your first invoice to start tracking payments."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {shown.map((inv) => {
              const status = computeStatus(inv, today);
              return (
                <Link
                  key={inv.id}
                  href={`/app/invoices/${inv.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50"
                >
                  <span>
                    <span className="font-medium">{inv.number}</span>{" "}
                    <span className="text-slate-500">· {inv.customer_name}</span>
                    <span className="block text-xs text-slate-400 sm:inline">
                      {" "}
                      · due {formatDate(inv.due_date)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-medium">{formatMoney(Number(inv.amount), inv.currency)}</span>
                    <StatusBadge status={status} />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
