"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { Button, Card, ErrorBox, Field, Input, NoticeBox } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { business_name: businessName } },
    });
    if (signUpError) {
      setBusy(false);
      setError(signUpError.message);
      return;
    }
    // The profile, templates and reminder settings are created by a database
    // trigger on signup (see supabase/migrations/002_profile_trigger.sql),
    // so there is nothing to seed here — with email confirmation on, there
    // is no session yet at this point and a browser-side insert would be
    // blocked by row-level security.
    setBusy(false);
    if (data.session) {
      router.replace("/app");
    } else {
      setMessage(
        "Account created. Please check your email for a confirmation link, then log in.",
      );
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Link href="/" className="text-xl font-bold text-navy-900">
          Invoice<span className="text-brand-600">Flow</span>
        </Link>
        <h1 className="mt-4 text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">
          Free plan — 5 invoices a month. Already have an account?{" "}
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            Log in
          </Link>
        </p>
        {!isSupabaseConfigured() ? (
          <div className="mt-4">
            <NoticeBox tone="warn">
              Supabase is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and
              NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment to enable sign-up.
            </NoticeBox>
          </div>
        ) : null}
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Field label="Business name">
            <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Your business or freelance name" />
          </Field>
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </Field>
          <Field label="Password" hint="At least 8 characters.">
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Choose a strong password" />
          </Field>
          <ErrorBox message={error} />
          {message ? <NoticeBox tone="success">{message}</NoticeBox> : null}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Creating your account…" : "Create account"}
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500">
          By signing up you agree to our{" "}
          <Link href="/terms" className="text-brand-600 hover:underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-brand-600 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </Card>
    </div>
  );
}
