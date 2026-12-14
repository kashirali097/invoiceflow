"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/components/AppShell";
import { PLANS, isProOrBetter, type TeamMember } from "@/lib/types";
import { Button, Card, ErrorBox, Field, Input, Loading, NoticeBox } from "@/components/ui";

export default function SettingsPage() {
  const { profile, loading: profileLoading } = useProfile();
  const [businessName, setBusinessName] = useState("");
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    setBusinessName(profile.business_name ?? "");
    supabase
      .from("team_members")
      .select("*")
      .order("created_at")
      .then(({ data }) => {
        setTeam((data as TeamMember[]) ?? []);
        setLoading(false);
      });
  }, [profile]);

  async function saveBusiness(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase
      .from("profiles")
      .update({ business_name: businessName.trim() || null })
      .eq("id", profile.id);
    setBusy(false);
    if (err) setError(err.message);
    else setNotice("Business name saved. It appears in your reminder emails.");
  }

  async function startTrial() {
    if (!profile) return;
    setBusy(true);
    setError(null);
    const trialEnds = new Date();
    trialEnds.setDate(trialEnds.getDate() + 14);
    const { error: err } = await supabase
      .from("profiles")
      .update({ trial_ends_at: trialEnds.toISOString() })
      .eq("id", profile.id);
    setBusy(false);
    if (err) setError(err.message);
    else {
      setNotice("Your 14-day Pro trial has started — automatic reminders are now on. No card was charged.");
      window.location.reload();
    }
  }

  async function invite(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setError(null);
    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      setError("You are not signed in.");
      return;
    }
    const { error: err } = await supabase.from("team_members").insert({
      user_id: user.id,
      email: inviteEmail.trim(),
      role: "member",
      status: "invited",
    });
    setBusy(false);
    if (err) setError(err.message);
    else {
      setInviteEmail("");
      setNotice(
        "Invite saved. The teammate will get an email invite once an email provider is connected; until then their status stays “invited”.",
      );
      const { data } = await supabase.from("team_members").select("*").order("created_at");
      setTeam((data as TeamMember[]) ?? []);
    }
  }

  if (profileLoading || loading) return <Loading label="Loading settings…" />;
  if (!profile) return <p className="py-10 text-center text-sm text-slate-500">No profile found.</p>;

  const isPro = isProOrBetter(profile.plan, profile.trial_ends_at);
  const trialActive =
    profile.trial_ends_at !== null && new Date(profile.trial_ends_at) > new Date();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>
      <ErrorBox message={error} />
      {notice ? <NoticeBox tone="success">{notice}</NoticeBox> : null}

      <Card className="p-5">
        <h2 className="font-semibold">Business</h2>
        <form onSubmit={saveBusiness} className="mt-4 space-y-4">
          <Field label="Business name" hint="Used in your reminder emails as {{business_name}}.">
            <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
          </Field>
          <Button type="submit" disabled={busy}>
            Save
          </Button>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold">Plan &amp; billing</h2>
        <p className="mt-2 text-sm">
          Current plan:{" "}
          <strong className="capitalize">
            {profile.plan}
            {trialActive ? " (trial)" : ""}
          </strong>
          {trialActive && profile.trial_ends_at ? (
            <> · trial ends {new Date(profile.trial_ends_at).toLocaleDateString("en-GB")}</>
          ) : null}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(Object.keys(PLANS) as Array<keyof typeof PLANS>).map((key) => (
            <div
              key={key}
              className={`rounded-lg border p-4 text-sm ${
                profile.plan === key ? "border-brand-600 ring-2 ring-brand-100" : "border-slate-200"
              }`}
            >
              <p className="font-semibold">
                {PLANS[key].name} · {PLANS[key].price}/month
              </p>
              <ul className="mt-2 space-y-1 text-slate-600">
                {PLANS[key].features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {!isPro ? (
          <div className="mt-4">
            <Button onClick={startTrial} disabled={busy}>
              Start 14-day Pro trial — no card
            </Button>
          </div>
        ) : null}
        <p className="mt-4 text-sm text-slate-500">
          Upgrading to a paid plan saves your place for checkout. Checkout is
          not connected yet — no payment is taken until a payment provider is
          connected. See <Link href="/pricing" className="text-brand-600 hover:underline">Pricing</Link> for
          the plans.
        </p>
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold">Team members</h2>
        <p className="mt-1 text-sm text-slate-500">
          Business plan feature. Invite teammates by email; they can help manage
          invoices once team sign-in is enabled.
        </p>
        <form onSubmit={invite} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="teammate@example.com"
            className="sm:max-w-xs"
          />
          <Button type="submit" disabled={busy || profile.plan !== "business"} variant="secondary">
            Invite
          </Button>
        </form>
        {profile.plan !== "business" ? (
          <p className="mt-2 text-xs text-slate-500">
            Invites are available on the Business plan.
          </p>
        ) : null}
        {team.length > 0 ? (
          <div className="mt-3 divide-y divide-slate-100 text-sm">
            {team.map((m) => (
              <div key={m.id} className="flex justify-between py-2">
                <span>{m.email}</span>
                <span className="capitalize text-slate-500">{m.status}</span>
              </div>
            ))}
          </div>
        ) : null}
      </Card>
    </div>
  );
}
