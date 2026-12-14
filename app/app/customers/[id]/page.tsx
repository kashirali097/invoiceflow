"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { computeStatus } from "@/lib/reminders";
import { formatDate, formatMoney, todayString } from "@/lib/format";
import type { Customer, Invoice } from "@/lib/types";
import { Card, EmptyState, Loading, StatusBadge } from "@/components/ui";

export default function CustomerDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([
      supabase.from("customers").select("*").eq("id", id).single(),
      supabase.from("invoices").select("*").eq("customer_id", id).order("due_date", { ascending: false }),
    ]).then(([c, inv]) => {
      if (!alive) return;
      if (!c.error) setCustomer(c.data as Customer);
      if (!inv.error) setInvoices((inv.data as Invoice[]) ?? []);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  if (loading) return <Loading label="Loading customer…" />;
  if (!customer) return <p className="py-10 text-center text-sm text-slate-500">Customer not found.</p>;

  const today = todayString();
  const outstanding = invoices
    .filter((i) => i.status !== "paid")
    .reduce((s, i) => s + Number(i.amount), 0);
  const paidTotal = invoices
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + Number(i.amount), 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{customer.name}</h1>
        <p className="text-sm text-slate-500">{customer.email}</p>
        {customer.notes ? <p className="mt-2 text-sm">{customer.notes}</p> : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Outstanding</p>
          <p className="mt-1 text-2xl font-bold text-orange-700">{formatMoney(outstanding, "USD")}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Paid to date</p>
          <p className="mt-1 text-2xl font-bold text-green-700">{formatMoney(paidTotal, "USD")}</p>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-semibold">Payment history</h2>
        {invoices.length === 0 ? (
          <EmptyState title="No invoices for this customer yet" />
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {invoices.map((inv) => (
              <Link
                key={inv.id}
                href={`/app/invoices/${inv.id}`}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-slate-50"
              >
                <span>
                  <span className="font-medium">{inv.number}</span>{" "}
                  <span className="text-slate-500">· due {formatDate(inv.due_date)}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-medium">{formatMoney(Number(inv.amount), inv.currency)}</span>
                  <StatusBadge status={computeStatus(inv, today)} />
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
