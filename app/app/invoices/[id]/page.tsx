"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { computeStatus, reminderTypeLabel } from "@/lib/reminders";
import { formatDate, formatMoney, todayString } from "@/lib/format";
import { CURRENCIES, type Invoice, type ReminderLog } from "@/lib/types";
import { Button, Card, ErrorBox, Field, Input, Loading, NoticeBox, Select, StatusBadge, TextArea } from "@/components/ui";

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [logs, setLogs] = useState<ReminderLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.all([
      supabase.from("invoices").select("*").eq("id", id).single(),
      supabase.from("reminder_logs").select("*").eq("invoice_id", id).order("created_at", { ascending: false }),
    ]).then(([inv, logRes]) => {
      if (!alive) return;
      if (inv.error) setError(inv.error.message);
      else {
        const row = inv.data as Invoice;
        setInvoice(row);
        setAmount(String(row.amount));
        setDueDate(row.due_date);
        setDescription(row.description ?? "");
      }
      if (!logRes.error) setLogs((logRes.data as ReminderLog[]) ?? []);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  async function refreshLogs() {
    const { data } = await supabase
      .from("reminder_logs")
      .select("*")
      .eq("invoice_id", id)
      .order("created_at", { ascending: false });
    setLogs((data as ReminderLog[]) ?? []);
  }

  async function togglePaid() {
    if (!invoice) return;
    setBusy(true);
    setError(null);
    const next = invoice.status === "paid" ? "unpaid" : "paid";
    const { error: err } = await supabase.from("invoices").update({ status: next }).eq("id", id);
    setBusy(false);
    if (err) setError(err.message);
    else setInvoice({ ...invoice, status: next });
  }

  async function sendManualReminder() {
    if (!invoice) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const res = await fetch("/api/reminders/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token ?? ""}`,
      },
      body: JSON.stringify({ invoiceId: id, type: "manual" }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Could not send the reminder.");
      return;
    }
    if (json.status === "sent") {
      setNotice("Reminder sent by email.");
    } else if (json.status === "queued") {
      setNotice(
        "Reminder queued — no email provider is connected yet, so it is saved in the log with its full text. Connect an email provider in Settings to send automatically.",
      );
    } else {
      setNotice("That reminder was already queued — duplicates are blocked.");
    }
    await refreshLogs();
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!invoice) return;
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase
      .from("invoices")
      .update({ amount: parsed, due_date: dueDate, description: description.trim() || null })
      .eq("id", id);
    setBusy(false);
    if (err) setError(err.message);
    else {
      setInvoice({ ...invoice, amount: parsed, due_date: dueDate, description: description.trim() || null });
      setEditing(false);
    }
  }

  async function deleteInvoice() {
    if (!invoice) return;
    if (!window.confirm(`Delete invoice ${invoice.number}? This cannot be undone.`)) return;
    setBusy(true);
    const { error: err } = await supabase.from("invoices").delete().eq("id", id);
    setBusy(false);
    if (err) setError(err.message);
    else router.push("/app/invoices");
  }

  if (loading) return <Loading label="Loading invoice…" />;
  if (!invoice) return <p className="py-10 text-center text-sm text-slate-500">Invoice not found.</p>;

  const status = computeStatus(invoice, todayString());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{invoice.number}</h1>
          <p className="text-sm text-slate-500">
            {invoice.customer_name} · {invoice.customer_email}
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      <ErrorBox message={error} />
      {notice ? <NoticeBox tone="success">{notice}</NoticeBox> : null}

      <Card className="p-5">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Amount</dt>
            <dd className="text-lg font-bold">{formatMoney(Number(invoice.amount), invoice.currency)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Due date</dt>
            <dd className="font-medium">{formatDate(invoice.due_date)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Issue date</dt>
            <dd className="font-medium">{formatDate(invoice.issue_date)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Description</dt>
            <dd>{invoice.description || "—"}</dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={togglePaid} disabled={busy} variant={invoice.status === "paid" ? "secondary" : "primary"}>
            {invoice.status === "paid" ? "Mark unpaid" : "Mark paid"}
          </Button>
          {invoice.status !== "paid" ? (
            <Button onClick={sendManualReminder} disabled={busy} variant="secondary">
              Send reminder now
            </Button>
          ) : null}
          <Button onClick={() => setEditing(!editing)} variant="secondary">
            {editing ? "Cancel edit" : "Edit"}
          </Button>
          <Button onClick={deleteInvoice} disabled={busy} variant="danger">
            Delete
          </Button>
        </div>

        {editing ? (
          <form onSubmit={saveEdit} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Amount">
                <Input type="number" step="0.01" min="0" required value={amount} onChange={(e) => setAmount(e.target.value)} />
              </Field>
              <Field label="Currency">
                <Select value={invoice.currency} disabled>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Due date">
                <Input type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </Field>
            </div>
            <Field label="Description">
              <TextArea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </form>
        ) : null}
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold">Reminder history</h2>
        {logs.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            No reminders yet for this invoice. Automatic reminders follow your
            schedule; you can also send one manually above.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {logs.map((log) => (
              <div key={log.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{reminderTypeLabel(log.type)}</span>
                  <StatusBadge status={log.status} />
                </div>
                <p className="mt-1 text-slate-500">
                  Scheduled {formatDate(log.scheduled_date)} · {log.subject}
                </p>
                {log.error ? <p className="mt-1 text-xs text-amber-700">{log.error}</p> : null}
                <details className="mt-1">
                  <summary className="cursor-pointer text-xs text-brand-600">View email text</summary>
                  <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-3 text-xs text-slate-700">
                    {log.body}
                  </pre>
                </details>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
