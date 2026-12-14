import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getBillingProvider } from "@/lib/billing";
import type { Plan } from "@/lib/types";

/**
 * Record a user's upgrade choice. Checkout is not connected yet, so this
 * only saves their place (in `checkout_intents`) and returns a clear
 * message saying no payment was taken. When a provider is connected,
 * `getBillingProvider().createCheckout()` will return a checkout URL
 * instead — see lib/billing.ts.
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

  let body: { plan?: Plan };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (body.plan !== "pro" && body.plan !== "business") {
    return NextResponse.json({ error: "Choose the Pro or Business plan." }, { status: 400 });
  }

  const provider = getBillingProvider();
  if (provider.connected) {
    const checkout = await provider.createCheckout(user.id, body.plan);
    return NextResponse.json({ ok: true, url: checkout.url, message: checkout.message });
  }

  // Not connected: record the intent, take no payment.
  const { error: insertError } = await userClient.from("checkout_intents").insert({
    user_id: user.id,
    plan: body.plan,
  });
  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }
  const intent = await provider.recordIntent(user.id, body.plan);
  return NextResponse.json({ ok: true, url: null, message: intent.message });
}
