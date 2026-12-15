"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/components/AppShell";
import { CURRENCIES, PLANS, type Customer } from "@/lib/types";
import { Button, Card, ErrorBox, Field, Input, NoticeBox, Select, TextArea } from "@/components/ui";
import { todayString } from "@/lib/format";

export default function NewInvoicePage() {
  const router = useRouter();
  const { profile } = useProfile();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [number, setNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [issueDate, setIssueDate] = useState(todayString());
  const [dueDate, setDueDate] = useState(todayString());
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from("customers")
      .select("*")
      .order("name")
      .then(({ data }) => setCustomers((data as Customer[]) ?? []));
    // Suggest the next invoice number.
    supabase
      .from("invoices")
      .select("number")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        const nums = (data ?? []).map((r) => r.number as string);
        let max = 0;
        for (const n of nums) {
          const m = n.match(/(\d+)\s*$/);
          if (m) max = Math.max(max, parseInt(m[1], 10));
        }
        setNumber(`INV-${String(max + 1).padStart(3, "0")}`);
      });
  }, []);

  function pickCustomer(id: string) {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerEmail(c.email);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = Number(amount);
    if (!customerName.trim() || !customerEmail.trim() || !number.trim()) {
      setError("Customer name, email and invoice number are required.");
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (dueDate < issueDate) {
      setError("Due date cannot be before the issue date.");
      return;
    }
    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      setError("You are not signed in. Please log in again.");
      return;
    }

    // Free plan limit: 5 invoices per calendar month.
    if (profile?.plan === "free") {
      const monthStart = new Date();
      monthStart.setUTCDate(1);
      monthStart.setUTCHours(0, 0, 0, 0);
      const { count, error: countError } = await supabase
        .from("invoices")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", monthStart.toISOString());
      if (countError) {
        setBusy(false);
        setError(countError.message);
        return;
      }
      if ((count ?? 0) >= (PLANS.free.monthlyInvoices ?? 5)) {
        setBusy(false);
        setError(
          "You have used your 5 free invoices for this month. Start a Pro trial or upgrade to add more.",
        );
        return;
      }
    }

    // Link the invoice to a customer record: reuse the picked customer, or
    // create one from the typed name/email (reusing an existing record with
    // the same email so the Customers list stays clean). Without this, a
    // typed-in customer never appeared in Customers.
    let linkedCustomerId: string | null = customerId || null;
    if (!linkedCustomerId) {
      const { data: existing } = await supabase
        .from("customers")
        .select("id")
        .eq("user_id", user.id)
        .eq("email", customerEmail.trim())
        .limit(1)
        .maybeSingle();
      if (existing) {
        linkedCustomerId = (existing as { id: string }).id;
      } else {
        const { data: created, error: custError } = await supabase
          .from("customers")
          .insert({
            user_id: user.id,
            name: customerName.trim(),
            email: customerEmail.trim(),
          })
          .select("id")
          .single();
        if (custError) {
          setBusy(false);
          setError(custError.message);
          return;
        }
        linkedCustomerId = (created as { id: string }).id;
      }
    }

    const { error: insertError } = await supabase.from("invoices").insert({
      user_id: user.id,
      customer_id: linkedCustomerId,
      customer_name: customerName.trim(),
      customer_email: customerEmail.trim(),
      number: number.trim(),
      amount: parsed,
      currency,
      issue_date: issueDate,
      due_date: dueDate,
      description: description.trim() || null,
      status: "unpaid",
    });
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    router.push("/app/invoices");
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">New invoice</h1>
      <Card className="max-w-2xl p-5 sm:p-6">
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Customer (saved)">
            <Select value={customerId} onChange={(e) => pickCustomer(e.target.value)}>
              <option value="">— Type a new customer below —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.email})
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer name">
              <Input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </Field>
            <Field label="Customer email">
              <Input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Invoice number">
              <Input required value={number} onChange={(e) => setNumber(e.target.value)} />
            </Field>
            <Field label="Amount">
              <Input
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="750.00"
              />
            </Field>
            <Field label="Currency">
              <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Issue date">
              <Input type="date" required value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
            </Field>
            <Field label="Due date">
              <Input type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </Field>
          </div>
          <Field label="Description (optional)">
            <TextArea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this invoice for?" />
          </Field>
          <ErrorBox message={error} />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Create invoice"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
      <NoticeBox>
        Reminders for this invoice follow your schedule in Reminders — 3 days
        before, on the due date, and 3 and 7 days after, by default.
      </NoticeBox>
    </div>
  );
}
