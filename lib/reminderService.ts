import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { dueRemindersForInvoice } from "./reminders";
import { renderTemplate, templateKeyForReminder, type TemplateVars } from "./templates";
import type { Invoice, ReminderSettings, ReminderType } from "./types";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM);
}

interface TemplateRow {
  key: string;
  subject: string;
  body: string;
}

async function loadTemplates(
  client: SupabaseClient,
  userId: string,
): Promise<Record<string, TemplateRow>> {
  const { data } = await client.from("templates").select("key, subject, body").eq("user_id", userId);
  const map: Record<string, TemplateRow> = {};
  for (const row of data ?? []) map[row.key] = row as TemplateRow;
  return map;
}

async function sendEmail(to: string, subject: string, body: string): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { ok: false, error: "Email provider not connected" };
  }
  try {
    const resend = new Resend(process.env.RESEND_API_KEY as string);
    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM as string,
      to,
      subject,
      text: body,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unknown email error" };
  }
}

export interface ReminderResult {
  invoiceId: string;
  type: ReminderType;
  scheduledDate: string;
  status: "queued" | "sent" | "failed" | "skipped_duplicate";
  error?: string;
}

/**
 * Queue (and send, when an email provider is connected) one reminder for
 * one invoice. Duplicate protection: the unique constraint on
 * (invoice_id, type, scheduled_date) means a second attempt for the same
 * reminder is skipped, never sent twice.
 */
export async function queueReminder(
  client: SupabaseClient,
  params: {
    userId: string;
    invoice: Invoice;
    type: ReminderType;
    scheduledDate: string;
    businessName: string;
  },
): Promise<ReminderResult> {
  const { userId, invoice, type, scheduledDate, businessName } = params;
  const templates = await loadTemplates(client, userId);
  const templateKey = templateKeyForReminder(type);
  const template = templates[templateKey];
  const vars: TemplateVars = {
    customer_name: invoice.customer_name,
    invoice_number: invoice.number,
    amount: Number(invoice.amount).toFixed(2),
    currency: invoice.currency,
    due_date: invoice.due_date,
    business_name: businessName || "InvoiceFlow",
  };
  const subject = template
    ? renderTemplate(template.subject, vars)
    : `Reminder: Invoice ${invoice.number} — ${Number(invoice.amount).toFixed(2)} ${invoice.currency}`;
  const body = template
    ? renderTemplate(template.body, vars)
    : `Hi ${invoice.customer_name},\n\nInvoice ${invoice.number} for ${Number(invoice.amount).toFixed(2)} ${invoice.currency} is due on ${invoice.due_date}.\n\nThank you,\n${businessName || "InvoiceFlow"}`;

  // Insert the log row first; the unique constraint blocks duplicates.
  const { data, error } = await client
    .from("reminder_logs")
    .insert({
      user_id: userId,
      invoice_id: invoice.id,
      customer_email: invoice.customer_email,
      type,
      scheduled_date: scheduledDate,
      status: "queued",
      subject,
      body,
    })
    .select("id")
    .single();

  if (error) {
    // 23505 = unique violation: this exact reminder was already queued.
    if ((error as { code?: string }).code === "23505") {
      return { invoiceId: invoice.id, type, scheduledDate, status: "skipped_duplicate" };
    }
    return { invoiceId: invoice.id, type, scheduledDate, status: "failed", error: error.message };
  }

  const logId = (data as { id: string }).id;
  const sent = await sendEmail(invoice.customer_email, subject, body);
  if (sent.ok) {
    await client
      .from("reminder_logs")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("id", logId);
    return { invoiceId: invoice.id, type, scheduledDate, status: "sent" };
  }
  // Not sent (usually: no email provider connected). The reminder stays
  // "queued" with the reason recorded — never marked "sent" falsely.
  await client.from("reminder_logs").update({ error: sent.error ?? null }).eq("id", logId);
  return {
    invoiceId: invoice.id,
    type,
    scheduledDate,
    status: "queued",
    error: sent.error,
  };
}

/**
 * Daily automatic reminder check. Scans every unpaid invoice of every
 * user, queues the reminders that are due, and returns a summary.
 * Automatic reminders only run for users on Pro/Business or an active
 * trial; Free-plan users get manual reminders only.
 */
export async function runDailyReminderCheck(client: SupabaseClient): Promise<{
  checked: number;
  queued: number;
  sent: number;
  skipped: number;
  failed: number;
}> {
  const todayStr = today();
  const summary = { checked: 0, queued: 0, sent: 0, skipped: 0, failed: 0 };

  const { data: profiles } = await client
    .from("profiles")
    .select("id, business_name, plan, trial_ends_at");
  if (!profiles) return summary;

  for (const profile of profiles as {
    id: string;
    business_name: string | null;
    plan: string;
    trial_ends_at: string | null;
  }[]) {
    const isPro =
      profile.plan === "pro" ||
      profile.plan === "business" ||
      (profile.trial_ends_at !== null && new Date(profile.trial_ends_at).getTime() > Date.now());
    if (!isPro) continue; // Free plan: manual reminders only.

    const { data: settingsRows } = await client
      .from("reminder_settings")
      .select("*")
      .eq("user_id", profile.id)
      .limit(1);
    const settings: ReminderSettings = (settingsRows?.[0] as ReminderSettings) ?? {
      user_id: profile.id,
      before_3: true,
      on_due: true,
      after_3: true,
      after_7: true,
      from_name: null,
      from_email: null,
    };

    const { data: invoices } = await client
      .from("invoices")
      .select("*")
      .eq("user_id", profile.id)
      .eq("status", "unpaid");
    if (!invoices) continue;

    for (const invoice of invoices as Invoice[]) {
      summary.checked += 1;
      const due = dueRemindersForInvoice(invoice, settings, todayStr);
      for (const d of due) {
        const result = await queueReminder(client, {
          userId: profile.id,
          invoice,
          type: d.type,
          scheduledDate: d.scheduledDate,
          businessName: profile.business_name ?? "",
        });
        if (result.status === "sent") summary.sent += 1;
        else if (result.status === "queued") summary.queued += 1;
        else if (result.status === "skipped_duplicate") summary.skipped += 1;
        else summary.failed += 1;
      }
    }
  }
  return summary;
}
