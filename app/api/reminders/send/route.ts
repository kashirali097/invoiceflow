import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServiceClient, queueReminder } from "@/lib/reminderService";
import type { ReminderType } from "@/lib/types";

/**
 * Send (or queue) one manual reminder for an invoice, for the signed-in
 * user. The user is authenticated via their Supabase access token; the
 * invoice is checked to belong to them before anything is queued.
 * If no email provider is connected, the reminder is queued in the log
 * with its full text — never marked "sent" falsely.
 */
export async function POST(request: Request) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !anonKey) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }
  if (!token) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser(token);
  if (userError || !user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: { invoiceId?: string; type?: ReminderType };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.invoiceId) {
    return NextResponse.json({ error: "invoiceId is required." }, { status: 400 });
  }

  const service = getServiceClient();
  if (!service) {
    return NextResponse.json(
      { error: "Server is not configured (SUPABASE_SERVICE_ROLE_KEY is missing)." },
      { status: 503 },
    );
  }

  const { data: invoice, error: invError } = await service
    .from("invoices")
    .select("*")
    .eq("id", body.invoiceId)
    .eq("user_id", user.id)
    .single();
  if (invError || !invoice) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }
  if (invoice.status === "paid") {
    return NextResponse.json({ error: "This invoice is already paid." }, { status: 400 });
  }

  const { data: profile } = await service
    .from("profiles")
    .select("business_name")
    .eq("id", user.id)
    .single();

  const today = new Date().toISOString().slice(0, 10);
  const result = await queueReminder(service, {
    userId: user.id,
    invoice: invoice as never,
    type: (body.type as ReminderType) || "manual",
    scheduledDate: today,
    businessName: (profile as { business_name?: string } | null)?.business_name ?? "",
  });

  return NextResponse.json({ ok: true, ...result });
}
