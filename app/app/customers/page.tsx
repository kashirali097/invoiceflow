"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { Customer } from "@/lib/types";
import { Button, Card, EmptyState, ErrorBox, Field, Input, Loading, TextArea } from "@/components/ui";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error: err } = await supabase.from("customers").select("*").order("name");
    if (err) setError(err.message);
    else setCustomers((data as Customer[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      setError("You are not signed in. Please log in again.");
      return;
    }
    const { error: err } = await supabase.from("customers").insert({
      user_id: user.id,
      name: name.trim(),
      email: email.trim(),
      notes: notes.trim() || null,
    });
    setBusy(false);
    if (err) setError(err.message);
    else {
      setName("");
      setEmail("");
      setNotes("");
      await load();
    }
  }

  async function removeCustomer(id: string, customerName: string) {
    if (!window.confirm(`Delete customer ${customerName}? Their invoices stay, but will no longer link to a customer.`)) return;
    const { error: err } = await supabase.from("customers").delete().eq("id", id);
    if (err) setError(err.message);
    else await load();
  }

  if (loading) return <Loading label="Loading customers…" />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Customers</h1>
      <ErrorBox message={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-semibold">Add a customer</h2>
          <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <Field label="Name">
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" />
            </Field>
            <Field label="Email">
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex@example.com" />
            </Field>
            <Field label="Notes (optional)">
              <TextArea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Usual payment terms, contact notes…" />
            </Field>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save customer"}
            </Button>
          </form>
        </Card>
        <Card>
          {customers.length === 0 ? (
            <EmptyState title="No customers yet" hint="Add a customer to reuse them on new invoices." />
          ) : (
            <div className="divide-y divide-slate-100">
              {customers.map((c) => (
                <div key={c.id} className="flex items-center justify-between px-4 py-3">
                  <Link href={`/app/customers/${c.id}`} className="hover:underline">
                    <span className="font-medium">{c.name}</span>{" "}
                    <span className="text-sm text-slate-500">{c.email}</span>
                  </Link>
                  <Button variant="ghost" onClick={() => removeCustomer(c.id, c.name)}>
                    Delete
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
