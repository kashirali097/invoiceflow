"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button, Card, ErrorBox, Field, Input, NoticeBox } from "@/components/ui";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.replace("/app");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Link href="/" className="text-xl font-bold text-navy-900">
          Invoice<span className="text-brand-600">Flow</span>
        </Link>
        <h1 className="mt-4 text-2xl font-bold">Choose a new password</h1>
        <p className="mt-1 text-sm text-slate-500">
          You arrived here from your password reset email.
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Field label="New password" hint="At least 8 characters.">
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
          </Field>
          <ErrorBox message={error} />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Saving…" : "Save new password"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          Link expired?{" "}
          <Link href="/forgot-password" className="text-brand-600 hover:underline">
            Request a new one
          </Link>
        </p>
        <NoticeBox tone="info">
          If this page opened without a reset link, sign in normally from the{" "}
          <Link href="/login" className="font-medium underline">
            log in page
          </Link>
          .
        </NoticeBox>
      </Card>
    </div>
  );
}
