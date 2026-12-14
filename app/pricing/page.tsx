"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { PLANS, type Plan } from "@/lib/types";

function UpgradeButton({ plan }: { plan: Plan }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onClick() {
    setMessage(null);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      router.push("/signup");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/billing/intent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ plan }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMessage(json.error ?? "Something went wrong. Please try again.");
      return;
    }
    if (json.url) {
      window.location.href = json.url as string;
      return;
    }
    setMessage(json.message ?? "Your choice has been saved.");
  }

  return (
    <div>
      <button
        onClick={onClick}
        disabled={busy}
        className="block w-full rounded-lg bg-navy-900 px-4 py-2 text-center text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-50"
      >
        {busy ? "Saving…" : plan === "free" ? "Start free" : "Try 14 days free"}
      </button>
      {message ? <p className="mt-2 text-center text-xs text-slate-600">{message}</p> : null}
    </div>
  );
}

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white text-navy-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="text-xl font-bold">
          Invoice<span className="text-brand-600">Flow</span>
        </Link>
        <Link href="/signup" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Start free
        </Link>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <h1 className="pt-8 text-center text-3xl font-bold">Pricing that pays for itself</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
          One late invoice recovered covers months of Pro. Start free, upgrade
          when you are ready — the 14-day Pro trial needs no card.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {(Object.keys(PLANS) as Array<keyof typeof PLANS>).map((key) => {
            const plan = PLANS[key];
            return (
              <div
                key={key}
                className={`rounded-xl border p-6 ${
                  key === "pro" ? "border-brand-600 ring-2 ring-brand-100" : "border-slate-200"
                }`}
              >
                {key === "pro" ? (
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                    Most popular
                  </span>
                ) : null}
                <h2 className="mt-2 text-lg font-semibold">{plan.name}</h2>
                <p className="mt-1 text-4xl font-bold">
                  {plan.price}
                  <span className="text-base font-normal text-slate-500">/month</span>
                </p>
                <ul className="mt-5 space-y-2 text-sm text-slate-600">
                  {plan.features.map((f) => (
                    <li key={f}>✓ {f}</li>
                  ))}
                </ul>
                <div className="mt-6">
                  <UpgradeButton plan={key} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-8 text-center text-sm text-slate-500">
          Prices in USD. Choosing a paid plan saves your place for checkout —
          checkout is not connected yet, so no payment is taken until a payment
          provider is connected.
        </p>
      </main>
    </div>
  );
}
