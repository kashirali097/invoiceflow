/**
 * Billing — one module for checkout.
 *
 * InvoiceFlow sells subscriptions through a merchant-of-record provider
 * (Paddle or Lemon Squeezy) because Stripe does not support Pakistan-based
 * businesses directly. The provider handles checkout, tax, invoicing and
 * payouts; InvoiceFlow only needs to:
 *
 *   1. Create a checkout session for a plan (`createCheckout`).
 *   2. Receive webhooks when a subscription starts / renews / cancels
 *      (`handleWebhook`) and update the user's plan in `profiles`.
 *
 * Until a provider is connected, `getBillingProvider()` returns the
 * not-connected implementation below: choosing Upgrade records the user's
 * intent in `checkout_intents` and tells them clearly that checkout is
 * not live yet. No payment is ever taken by this implementation.
 *
 * TO CONNECT PADDLE (example):
 *   - Create a Paddle account, add products "InvoiceFlow Pro" ($5/mo) and
 *     "InvoiceFlow Business" ($12/mo); note their price IDs.
 *   - Set PADDLE_API_KEY, PADDLE_PRO_PRICE_ID, PADDLE_BUSINESS_PRICE_ID
 *     and PADDLE_WEBHOOK_SECRET in the environment.
 *   - Implement `createCheckout` with Paddle's transaction API and
 *     `handleWebhook` with Paddle's webhook verification, then return the
 *     Paddle provider from `getBillingProvider()`.
 * The same shape works for Lemon Squeezy (variant IDs instead of price IDs).
 */
import type { Plan } from "./types";

export interface CheckoutIntent {
  userId: string;
  plan: Plan;
  createdAt: string;
}

export interface BillingProvider {
  readonly name: string;
  readonly connected: boolean;
  createCheckout(userId: string, plan: Plan): Promise<{ url: string | null; message: string }>;
  recordIntent(userId: string, plan: Plan): Promise<{ ok: boolean; message: string }>;
}

/** Placeholder used until a real provider is connected. Never takes payment. */
class NotConnectedProvider implements BillingProvider {
  readonly name = "not-connected";
  readonly connected = false;

  async createCheckout(): Promise<{ url: string | null; message: string }> {
    return {
      url: null,
      message:
        "Checkout is not connected yet. Your place has been saved — we will let you know as soon as payments open. No payment has been taken.",
    };
  }

  async recordIntent(): Promise<{ ok: boolean; message: string }> {
    return {
      ok: true,
      message:
        "Your upgrade choice has been saved. Checkout is not connected yet — no payment has been taken.",
    };
  }
}

export function getBillingProvider(): BillingProvider {
  // Swap this return for the Paddle/Lemon Squeezy provider once keys exist.
  return new NotConnectedProvider();
}

/** Price IDs are filled in when the provider is connected. */
export const PROVIDER_PRICE_IDS: Record<Exclude<Plan, "free">, string | null> = {
  pro: process.env.PADDLE_PRO_PRICE_ID ?? process.env.LEMONSQUEEZY_PRO_VARIANT_ID ?? null,
  business:
    process.env.PADDLE_BUSINESS_PRICE_ID ?? process.env.LEMONSQUEEZY_BUSINESS_VARIANT_ID ?? null,
};
