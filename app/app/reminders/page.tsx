"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { reminderTypeLabel } from "@/lib/reminders";
import { formatDate } from "@/lib/format";
import type { ReminderLog, ReminderSettings } from "@/lib/types";
import { Button, Card, ErrorBox, Loading, NoticeBox, StatusBadge } from "@/components/ui";
import { isProOrBetter } from "@/lib/types";
import { useProfile } from "@/components/AppShell";

const TOGGLES: { key: keyof Omit<ReminderSettings, "user_id" | "from_name" | "from_email">; label: string }[] = [
  { key: "before_3", label: "3 days before the due date" },
  { key: "on_due", label: "On the due date" },
  { key: "after_3", label: "3 days after the due date" },
  { key: "after_7", label: "7 days after the due date" },
];

export default function RemindersPage() {
  const { profile } = useProfile();
  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [logs, setLogs] = useState<ReminderLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      supabase.from("reminder_settings").select("*").limit(1).single(),
      supabase.from("reminder_logs").select("*").order("created_at", { ascending: false }).limit(100),
    ]).then(([s, l]) => {
      if (!alive) return;
      if (!s.error && s.data) setSettings(s.data as ReminderSettings);
      if (!l.error) setLogs((l.data as ReminderLog[]) ?? []);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  async function saveSettings(next: ReminderSettings) {
    setSettings(next);
    setError(null);
    const { error: err } = await supabase.from("reminder_settings").upsert({
      user_id: next.user_id,
      before_3: next.before_3,
      on_due: next.on_due,
      after_3: next.after_3,
      after_7: next.after_7,
    });
    if (err) setError(err.message);
  }

  async function runCheck() {
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await fetch("/api/reminders/check", { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "The reminder check could not run.");
      return;
    }
    setNotice(
      `Check complete: ${json.summary.checked} invoices checked, ${json.summary.queued} queued, ${json.summary.sent} sent, ${json.summary.skipped} already queued (skipped).`,
    );
    const { data } = await supabase
      .from("reminder_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    setLogs((data as ReminderLog[]) ?? []);
  }

  if (loading) return <Loading label="Loading reminders…" />;

  const autoAllowed = profile ? isProOrBetter(profile.plan, profile.trial_ends_at) : false;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Reminders</h1>

      <NoticeBox tone="info">
        Reminders are queued by the daily check and by manual sends. Until an
        email provider is connected, queued reminders are <strong>not emailed</strong> —
        their full text is saved in the log below, where you can copy it or
        open it in your mail app. Nothing is ever marked &quot;sent&quot; unless
        it really was sent.
      </NoticeBox>

      {!autoAllowed ? (
        <NoticeBox tone="warn">
          You are on the Free plan, so automatic reminders are off. You can
          still send reminders manually from any invoice. Start a 14-day Pro
          trial from Pricing to turn automatic reminders on.
        </NoticeBox>
      ) : null}

      <ErrorBox message={error} />
      {notice ? <NoticeBox tone="success">{notice}</NoticeBox> : null}

      <Card className="p-5">
        <h2 className="font-semibold">Automatic reminder schedule</h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose when InvoiceFlow reminds your customers about unpaid invoices.
        </p>
        <div className="mt-4 space-y-3">
          {settings
            ? TOGGLES.map((t) => (
                <label key={t.key} className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={settings[t.key] as boolean}
                    disabled={!autoAllowed}
                    onChange={(e) => saveSettings({ ...settings, [t.key]: e.target.checked })}
                    className="h-4 w-4 accent-brand-600"
                  />
                  {t.label}
                </label>
              ))
            : "No settings yet — they are created when you sign up."}
        </div>
        <div className="mt-5">
          <Button onClick={runCheck} disabled={busy || !autoAllowed} variant="secondary">
            {busy ? "Checking…" : "Run reminder check now"}
          </Button>
          <p className="mt-2 text-xs text-slate-500">
            The daily check also runs automatically every morning.
          </p>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold">Delivery log</h2>
        {logs.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            No reminders yet. When a reminder is queued or sent, it appears here
            with its full text.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {logs.map((log) => (
              <div key={log.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {reminderTypeLabel(log.type)} · {log.customer_email}
                  </span>
                  <StatusBadge status={log.status} />
                </div>
                <p className="mt-1 text-slate-500">
                  Scheduled {formatDate(log.scheduled_date)} · {log.subject}
                </p>
                {log.error ? <p className="mt-1 text-xs text-amber-700">{log.error}</p> : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  <details>
                    <summary className="cursor-pointer text-xs text-brand-600">View email text</summary>
                    <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-3 text-xs text-slate-700">
                      {log.body}
                    </pre>
                  </details>
                  <a
                    href={`mailto:${encodeURIComponent(log.customer_email)}?subject=${encodeURIComponent(log.subject)}&body=${encodeURIComponent(log.body)}`}
                    className="text-xs font-medium text-brand-600 hover:underline"
                  >
                    Open in mail app →
                  </a>
                  <button
                    className="text-xs font-medium text-brand-600 hover:underline"
                    onClick={() => navigator.clipboard.writeText(`${log.subject}\n\n${log.body}`)}
                  >
                    Copy text
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
