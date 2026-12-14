"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Button, Card, ErrorBox, Field, Input, NoticeBox } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${appUrl}/reset-password`,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setMessage("If an account exists for that email, a password reset link is on its way.");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Link href="/" className="text-xl font-bold text-navy-900">
          Invoice<span className="text-brand-600">Flow</span>
        </Link>
        <h1 className="mt-4 text-2xl font-bold">Forgot your password?</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your account email and we will send you a reset link.
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </Field>
          <ErrorBox message={error} />
          {message ? <NoticeBox tone="success">{message}</NoticeBox> : null}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Sending…" : "Send reset link"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-brand-600 hover:underline">
            Back to log in
          </Link>
        </p>
      </Card>
    </div>
  );
}
