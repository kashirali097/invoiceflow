import { NextResponse } from "next/server";
import { getServiceClient, runDailyReminderCheck } from "@/lib/reminderService";

/**
 * Daily automatic reminder check.
 * Protected by CRON_SECRET: call with header `Authorization: Bearer <secret>`
 * or `?secret=<secret>`. Schedule it from Vercel Cron, Supabase scheduled
 * functions, or any scheduler, once a day.
 * Returns a summary; never exposes secrets.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET || "";
  if (!secret) {
    return NextResponse.json(
      { error: "Reminder check is not configured yet (CRON_SECRET is missing)." },
      { status: 503 },
    );
  }
  const auth = request.headers.get("authorization") || "";
  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret") || "";
  if (auth !== `Bearer ${secret}` && querySecret !== secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const client = getServiceClient();
  if (!client) {
    return NextResponse.json(
      { error: "Supabase service role is not configured (SUPABASE_SERVICE_ROLE_KEY is missing)." },
      { status: 503 },
    );
  }

  const summary = await runDailyReminderCheck(client);
  return NextResponse.json({ ok: true, summary });
}

export async function GET(request: Request) {
  return POST(request);
}
